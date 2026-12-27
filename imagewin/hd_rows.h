// SPDX-License-Identifier: GPL-2.0-or-later
#ifndef EXULT_HD_ROWS_H
#define EXULT_HD_ROWS_H

#include <algorithm>
#include <array>
#include <atomic>
#include <condition_variable>
#include <functional>
#include <mutex>
#include <system_error>
#include <thread>

// The render thread submits one frame at a time and participates in painting
// it. Only independent output rows run here. All inputs stay read-only until
// the last worker has finished, before the render thread unlocks the texture.
class Hd_rows {
	using Paint = std::function<void(int)>;
	std::array<std::thread, 5> workers;
	std::mutex mutex;
	std::condition_variable start, done;
	unsigned count = 0, pending = 0, generation = 0;
	bool stopping = false;
	const Paint* paint = nullptr;
	int height = 0;
	std::atomic<int> next{0};

	void draw() {
		// Rows near lights, rain and shadows can cost more than open terrain.
		for (;;) {
			const int y = next.fetch_add(1, std::memory_order_relaxed);
			if (y >= height) {
				return;
			}
			(*paint)(y);
		}
	}

	void worker() {
		unsigned previous = 0;
		std::unique_lock<std::mutex> lock(mutex);
		for (;;) {
			start.wait(lock, [&] { return stopping || previous != generation; });
			if (stopping) {
				return;
			}
			previous = generation;
			lock.unlock();
			draw();
			lock.lock();
			if (--pending == 0) {
				done.notify_one();
			}
		}
	}

public:
	// Share the same helpers between the surface and final color passes.
	static Hd_rows& renderer() {
		static Hd_rows rows;
		return rows;
	}

	Hd_rows() {
		const unsigned limit = std::min<unsigned>(workers.size(), std::thread::hardware_concurrency() / 2);
		for (; count < limit; ++count) {
			try {
				workers[count] = std::thread(&Hd_rows::worker, this);
			} catch (const std::system_error&) {
				break;    // The render thread can finish the work on its own.
			}
		}
	}

	~Hd_rows() {
		{
			std::lock_guard<std::mutex> lock(mutex);
			stopping = true;
		}
		start.notify_all();
		for (unsigned i = 0; i < count; ++i) {
			workers[i].join();
		}
	}

	void run(int rows, const Paint& draw_row) {
		std::unique_lock<std::mutex> lock(mutex);
		paint = &draw_row;
		height = rows;
		next.store(0, std::memory_order_relaxed);
		pending = count;
		++generation;
		lock.unlock();
		start.notify_all();
		draw();
		lock.lock();
		done.wait(lock, [&] { return pending == 0; });
		paint = nullptr;
	}
};

#endif
