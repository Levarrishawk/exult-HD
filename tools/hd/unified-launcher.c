// SPDX-License-Identifier: GPL-2.0-or-later
// Exult draws the selection screen. This GUI process owns its lifetime so a
// switch can release the current game's entire working set before restarting.
#define WIN32_LEAN_AND_MEAN
#include <windows.h>
#include <wchar.h>

#define MENU_COMMAND L"\".\\Exult.exe\" -p -c exult.cfg"
#if defined(HD_FOV)
#define FIRST_COMMAND MENU_COMMAND L" --fov"
#elif defined(HD_SS)
#define FIRST_COMMAND MENU_COMMAND L" --ss"
#else
#define FIRST_COMMAND MENU_COMMAND
#endif

static int report(const wchar_t *message) {
	MessageBoxW(NULL, message, L"Ultima VII HD Remaster", MB_OK | MB_ICONERROR);
	return 1;
}

int WINAPI wWinMain(HINSTANCE instance, HINSTANCE previous, PWSTR args, int show) {
	(void)instance;
	(void)previous;
	(void)args;
	(void)show;

	// Use the installation beside this executable even when a shortcut
	// specifies a different working directory.
	static wchar_t folder[32768];
	DWORD length = GetModuleFileNameW(NULL, folder, ARRAYSIZE(folder));
	if (!length || length >= ARRAYSIZE(folder))
		return report(L"Windows could not locate the Ultima VII HD installation.");
	wchar_t *separator = wcsrchr(folder, L'\\');
	if (!separator)
		return report(L"Windows could not locate the Ultima VII HD folder.");
	separator[1] = L'\0';
	if (!SetCurrentDirectoryW(folder))
		return report(L"Windows could not open the Ultima VII HD folder.");
	if (GetFileAttributesW(L"exult.cfg") == INVALID_FILE_ATTRIBUTES)
		return report(L"Missing exult.cfg. Keep the launcher in the Ultima VII HD folder.");
	if (!SetEnvironmentVariableW(L"EXULT_HD_LAUNCHER", L"1"))
		return report(L"Windows could not enable game switching.");

	const wchar_t *command = FIRST_COMMAND;
	for (;;) {
		// CreateProcessW can modify the command line. Supply a new writable
		// copy each time and never forward a caller's arguments or handles.
		wchar_t line[ARRAYSIZE(FIRST_COMMAND)];
		wcscpy(line, command);
		STARTUPINFOW startup = {0};
		startup.cb = sizeof(startup);
		PROCESS_INFORMATION game = {0};
		if (!CreateProcessW(L".\\Exult.exe", line, NULL, NULL, FALSE, CREATE_NO_WINDOW,
							NULL, folder, &startup, &game))
			return report(L"Could not start Exult.exe. Keep the launcher and the game files together in the Ultima VII HD folder.");
		CloseHandle(game.hThread);
		DWORD result;
		BOOL finished = WaitForSingleObject(game.hProcess, INFINITE) == WAIT_OBJECT_0
						&& GetExitCodeProcess(game.hProcess, &result);
		CloseHandle(game.hProcess);
		if (!finished)
			return report(L"Windows could not determine whether the game closed.");
		if (result != 42)
			return (int)result;
		// Only a confirmed switch returns 42. Direct launches also return
		// to the common selector instead of restarting the same game.
		command = MENU_COMMAND;
	}
}
