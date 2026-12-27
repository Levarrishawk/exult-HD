// SPDX-License-Identifier: GPL-2.0-or-later
import assert from 'node:assert/strict';
import {inflateSync} from 'node:zlib';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';

const read=name=>readFileSync(join(process.argv[2]??'.hd-work/Trinsic/pack',name));
const lines=name=>read(name+'.txt').toString().trim().split(/\r?\n/);
const [header,...rows]=lines('gumps');
assert.equal(header,'exult-bg-gumps-4x-v1');
const classic=new Map([
    [57,'740d4268'],[58,'1de12675'],[59,'f20f8634'],[60,'e4f42d20'],
    [61,'aa5a93f6'],[62,'cd0db5b9'],[63,'c60dcb86'],[65,'fc28cfb8'],
    [66,'8baa2c19'],[67,'4e0beea2'],[68,'6619958f']
]);
const panels=new Map([
    ['journal16_0',[310,150,'6c33e6ad']],
    ...Array.from(classic,([id,hash])=>['gump'+id+'_0',[133,136,hash]]),
    ['gump32_0',[307,148,'80aa9729']],['gump55_0',[224,173,'7b4185f7']],
    ['gump49_0',[189,97,'f41fe110']],['gump50_0',[194,127,'794f564f']],
    ['gump51_0',[207,103,'2db27e41']],
    ['gump10_0',[147,104,'ce32b7f0']],['gump22_0',[117,70,'37fca2f9']],
    ['gump47_0',[133,136,'5c8852cf']],['paper123_0',[133,144,'33cd70fa']],
    // Match Container_gump::initialize. Each tuple ends with the item
    // rectangle and the lower right anchor of the separate checkmark.
    ['gump0_0',[151,88,'5028ebfd',46,28,74,32,24,44]],
    ['gump1_0',[169,68,'b5eb9f7f',50,20,80,24,24,52]],
    ['gump8_0',[131,118,'43b207c8',32,32,40,40,28,112]],
    ['gump9_0',[155,97,'23127e55',48,20,66,44,24,54]],
    ['gump11_0',[141,80,'3d1ec6f6',42,32,70,26,24,44]],
    ['gump26_0',[131,98,'790d4693',38,10,82,80,24,80]],
    ['gump27_0',[135,69,'a53e42fa',36,12,70,26,24,34]],
    ['gump53_0',[139,105,'fa9d2832',36,46,84,40,24,58]]
]);
// Dimensions, origins and fingerprints from Exult's resolved BG archive,
// including the imported heads. Keep these independent of the art importer.
// The antique cuirass has no sleeves. Its six blank frames stay original.
// The eight empty quiver frames (frame 1) also stay original.
// Sleeveless dresses have no separate arm paintings.
const layers=new Map(`125 0 18 19 3 10 ab0973d2
125 1 13 16 0 7 c9758630
126 0 17 17 2 10 784025dd
126 1 12 14 0 8 fa7ae89b
124 0 17 17 2 10 86ca7860
124 1 13 16 0 9 ca7d5e91
185 0 26 23 7 10 41f58759
185 1 13 19 2 8 d5eead65
186 0 18 25 3 8 2ae91aee
186 1 13 16 2 6 4a17236
187 0 17 22 2 8 71ebbc59
187 1 13 16 1 6 3f40482f
188 0 21 19 5 10 7501295c
188 1 21 19 6 10 e89ece0c
190 0 16 17 2 10 ea1dc1c7
190 1 13 15 1 8 8b076d8a
189 0 16 16 2 9 649ca6a1
189 1 13 15 1 8 b76239a1
181 0 41 65 8 0 16e56e6b
181 1 31 10 7 3 a712bba7
181 2 34 12 11 7 81ad550a
179 0 41 65 8 0 67688eea
179 1 31 10 7 3 2bbbe7af
179 2 34 12 11 7 cf73e10e
8 0 52 68 13 0 5a94499b
8 1 33 12 9 5 840a39d
8 2 37 12 14 7 cfb5338a
184 0 19 24 3 8 e8c2b089
184 1 20 24 3 10 51eb8cf4
184 2 19 24 3 8 3ac550a3
184 3 20 24 3 10 18be2069
203 0 19 18 3 16 33fb320f
203 1 19 17 2 16 acb43780
203 2 19 17 2 16 b173a3cb
203 3 19 17 2 16 40ab1165
203 4 19 17 2 16 730fe803
203 5 19 20 3 16 1f0d50fd
203 6 18 17 3 16 938adabf
203 7 18 17 3 16 11b8c6f9
203 8 18 17 3 16 e4eb2abe
203 9 18 17 3 16 1bd5116c
203 10 18 18 3 17 2d2ce362
120 0 10 9 9 0 d682578a
120 1 9 5 8 4 eb701866
120 2 23 18 22 0 889b5946
120 3 14 3 0 2 64b341b7
120 4 43 23 42 0 a6c53fe7
120 5 9 5 8 4 eb701866
198 0 10 9 9 0 fa331c32
198 1 9 5 8 4 b089433d
198 2 23 18 22 0 be8679a1
198 3 14 3 0 2 def4f0f0
198 4 43 23 42 0 cc4fa104
198 5 9 5 8 4 b089433d
122 0 10 9 9 0 4077ea17
122 1 9 5 8 4 16448325
122 2 23 18 22 0 e5e1c429
122 3 14 3 0 2 b45914a8
122 4 43 23 42 0 854db35c
122 5 9 5 8 4 16448325
147 0 10 9 9 0 589d8410
147 1 9 5 8 4 5498d352
147 2 23 18 22 0 baf115ba
147 3 14 3 0 2 9b7434ab
147 4 43 23 42 0 b53db6ab
147 5 9 5 8 4 5498d352
148 0 10 9 9 0 7faa2fa0
148 1 9 5 8 4 b2a50c09
148 2 23 18 22 0 27f353d5
148 3 14 3 0 2 74828950
148 4 43 23 42 0 1af9ba0
148 5 9 5 8 4 b2a50c09
54 0 18 8 8 5 a3b50709
54 1 20 8 10 6 7e521e57
89 0 13 14 0 0 8f14f678
9 0 24 25 18 4 5b504682
9 1 24 25 3 3 17661fb0
199 0 48 22 12 5 5556af9a
199 1 44 14 11 0 524d67ce
197 0 43 50 23 13 152363
197 1 43 52 23 13 8860a332
197 2 43 52 23 13 22acf33c
197 3 43 52 23 13 d8d18b37
197 4 43 52 23 13 53bfb7fa
197 5 43 52 23 13 2aee689a
208 0 21 17 9 19 3dc188ae
208 1 23 15 11 14 6e88e914
180 0 28 35 4 4 eb439ae2
180 1 30 38 6 6 a983aec0
180 2 45 32 15 2 dcbfdc09
180 3 48 35 15 4 81c9d576
180 4 29 30 7 2 a14514f4
180 5 34 35 10 4 724b225
180 6 33 30 14 1 50dbd448
180 7 35 35 14 4 15a49828
196 0 44 71 12 4 78524dba
196 1 44 70 12 6 f074d38d
170 0 44 71 12 4 b3e3287b
170 1 44 70 11 6 5e2f09dd
204 0 44 81 11 3 6b59810e
204 1 45 84 12 6 31ffb44
204 2 47 33 16 4 595574a9
204 3 49 33 16 4 7513cbd3
204 4 33 29 10 3 b5e3d5c2
204 5 38 31 12 2 43f73af2
204 6 41 31 16 2 6c2d3f3e
204 7 36 33 15 4 3632db0a
113 0 28 27 24 23 9772ca
113 1 28 27 27 12 f51a3c55
113 2 31 27 4 8 8a438b81
63 0 29 36 25 32 3d7a60f1
63 1 29 36 28 21 657152fa
15 0 29 19 19 18 13f47943
207 0 58 58 14 13 8b474137
34 0 30 36 8 13 1960e1fd
99 0 30 36 11 4 5213463b
117 0 31 31 9 12 98fbf34a
104 0 31 31 10 13 fa730569
104 1 58 58 14 13 3f6320eb
37 0 30 36 8 13 43b027e
75 0 30 36 8 13 c76d65b4
102 0 13 20 9 9 5fea583a
102 1 24 25 4 3 7609c152
76 0 36 36 33 33 f64910b9
76 1 33 61 4 13 af2320fc
62 0 34 65 31 11 2fd100ff
62 1 32 33 4 3 5f855069
192 0 10 19 9 16 45333f1
192 1 22 20 4 3 a4851d29
41 0 36 36 33 33 84fcbb48
41 1 33 61 4 13 2ee08da
77 0 27 32 24 24 51f2f3f5
77 1 32 32 4 10 69da9094
182 0 42 108 28 61 44e5ccec
182 1 69 98 12 15 39b4523b
182 2 69 98 13 17 57c76183
67 0 35 36 32 33 46f041f2
67 1 35 52 6 12 6a6ed7c7
177 0 19 19 16 16 a1ffb68f
177 1 13 21 12 5 43934b7f
12 0 22 22 20 20 553cb4a3
12 1 29 26 4 7 567bc560
36 0 19 19 16 16 bb1bee8c
36 1 13 22 12 5 9004c5c1
200 0 23 25 8 10 531f588c
200 1 13 14 -2 0 3711385a
200 2 13 14 -2 1 8b9a5597
110 0 36 36 33 33 b9da56bb
110 1 33 61 4 13 390fac0
29 0 30 28 26 24 fb7c7b83
29 1 32 29 4 10 f78418b1
193 0 57 62 26 30 190bb68b
193 1 57 62 28 18 8bd1c753
193 2 31 43 7 15 fdb0cc56
103 0 41 112 27 65 dc8e6652
103 1 68 98 12 17 9cc54b60
201 0 73 66 36 36 d54aa8c4
201 1 73 66 35 34 b1db2713
35 1 13 21 12 5 88fe2a4d
81 0 29 27 27 19 fbeafffe
81 1 29 30 4 3 85810b14
107 1 33 61 4 13 cc8a5a7d
48 0 36 36 33 33 6da7efd2
48 1 33 61 4 13 a0268968
16 0 13 19 12 16 fa26852c
16 1 22 20 4 6 7f11cd8c
109 0 36 36 33 33 9ce13314
109 1 33 61 4 13 2ea39a2c
172 0 23 18 22 17 780cad77
172 1 31 18 0 4 82ffcb91
191 0 19 19 16 16 83f75552
191 1 13 21 12 5 c2f64d56
115 0 34 65 31 11 183929e
115 1 32 33 4 3 ab5effb7
50 0 27 24 24 20 aae1ac02
50 1 31 24 4 6 9c2f2326
118 0 29 29 27 27 5d37d334
118 1 33 29 4 11 52127ca
42 0 29 28 27 26 46fae30d
42 1 31 29 4 10 9993f648
173 0 36 37 33 33 e390896a
173 1 33 62 4 14 27e767c4
95 0 19 19 16 16 de6fef8c
95 1 13 23 12 5 7b565f6
97 0 36 36 33 33 80fa20f9
97 1 34 61 4 13 a36ef3e
66 0 25 30 22 22 5fd4335e
66 1 29 30 4 8 fa5ff72e
98 0 30 29 26 22 476fd845
98 1 34 30 4 12 a33c88a4
134 0 26 25 23 22 57ea0c3a
134 1 31 27 4 9 6239587a
78 0 28 28 26 26 cf31ea80
78 1 33 29 4 11 cfef9b16
112 0 21 20 17 13 154425a4
112 1 28 21 4 7 d8c28585
205 0 19 43 18 8 58c69463
205 1 19 22 1 1 3cd3d7d0
183 0 40 99 26 52 2d29b351
183 1 71 96 15 15 5e2bf8a9
43 0 35 91 21 45 ea63e6a5
43 1 37 91 0 18 5dc95f4c
53 0 43 42 19 37 fce933cd
53 1 43 42 11 14 f9f30db6
174 0 40 112 26 65 a0d83121
174 1 81 97 25 16 5051233
84 0 46 112 32 65 15e02d2b
84 1 75 102 19 21 385da91f
51 0 43 42 19 37 77f443e2
51 1 43 42 11 14 59c1c4b0
5 0 46 45 22 40 182f5482
5 1 46 45 10 13 2fc6d0b2
108 1 52 51 11 13 a2be7709
49 1 75 102 19 21 5f8d398
93 0 40 112 26 65 44a1d427
93 1 81 97 25 16 211b139a
91 0 40 102 26 55 fc20d5e1
91 1 70 99 14 18 fbf8b32
83 0 45 42 21 37 ce2682f9
83 1 44 41 10 13 71fe3fe6
100 0 41 108 27 61 8a678cd
100 1 69 98 13 17 3cdd157
52 0 40 99 26 52 806a3caf
52 1 71 96 15 15 40ed0335
44 0 39 94 25 47 62d7ba2c
44 1 39 94 4 21 db68968c
139 0 52 51 28 46 ff5d0110
139 1 52 52 11 14 26457b79
175 0 104 176 42 86 f4eca512
175 1 104 176 42 86 d9a6d92f
133 0 46 20 0 17 5b7e4ca0
133 2 16 12 0 9 27f0b41
133 3 19 13 0 9 328d754
133 4 19 15 0 11 ecbea38a
32 0 38 40 32 33 7b44694f
32 1 38 39 9 15 dfff787d
202 0 61 57 32 33 3f2f45ca
202 1 61 57 32 33 b5b9f6ad
132 0 45 18 0 16 217a8fe7
132 2 16 12 0 9 27f0b41
132 3 19 13 0 9 328d754
132 4 19 15 0 11 ecbea38a
21 0 47 26 0 22 bcc7ccec
21 2 16 12 0 9 27f0b41
21 3 19 13 0 9 328d754
21 4 19 15 0 11 ecbea38a
68 0 46 20 0 17 bf6c7c13
68 2 16 12 0 9 27f0b41
68 3 19 13 0 9 328d754
68 4 19 15 0 11 ecbea38a
65 0 47 24 0 20 59d79c31
65 2 16 12 0 9 27f0b41
65 3 19 13 0 9 328d754
65 4 19 15 0 11 ecbea38a
206 0 47 23 3 19 c0957039
206 2 16 12 0 9 2baff143
206 3 19 13 0 9 26fea17d
206 4 19 15 0 11 501d3adf
101 0 47 23 0 19 dcad413
101 2 16 12 0 9 27f0b41
101 3 19 13 0 9 328d754
101 4 19 15 0 11 ecbea38a
17 0 39 76 22 44 b9e3d243
17 1 39 76 2 10 a2f51c4b
69 0 39 76 22 44 cfc70a0d
69 1 39 76 2 10 f84145cf
3 0 45 18 0 16 ab8e6ad
3 2 16 12 0 9 27f0b41
3 3 19 13 0 9 328d754
3 4 19 15 0 11 ecbea38a
194 0 27 85 15 39 a8123b0f
194 1 98 90 26 25 66eb43b5
195 0 19 15 0 11 f944e356
22 0 29 34 5 4 89e5b78d
22 1 31 38 5 7 4610280e
22 2 37 17 10 3 7af9e762
22 3 43 19 12 6 9590157b
22 4 34 16 9 3 c4bc999e
22 5 39 19 12 6 537b8d74
22 6 34 16 10 2 4c315553
22 7 34 19 12 6 121a54dc
92 0 29 34 5 4 c55ba4ac
92 1 31 38 5 7 a9e454c1
92 2 37 17 10 3 561cfe8b
92 3 44 19 13 6 f27d097f
92 4 34 16 9 3 eefbbe41
92 5 39 19 12 6 59c4f10a
92 6 34 16 10 2 fa1b7edb
92 7 35 19 13 6 785b22e7
85 0 36 36 10 5 1d487fb8
85 1 38 41 10 7 962b4411
85 2 47 33 16 4 b0d5674f
85 3 49 33 16 4 89fd5a59
85 4 33 29 10 3 90133515
85 5 38 31 12 2 955c04f1
85 6 41 31 16 2 bf624827
85 7 36 33 15 4 54a499c1
2 0 36 36 10 5 cf53a62a
2 1 38 41 10 7 86888d69
2 2 47 33 16 4 74ce58d2
2 3 49 33 16 4 105dd200
2 4 33 29 10 3 be9249e2
2 5 39 31 12 2 3f5386d9
2 6 41 31 16 2 820b7274
2 7 37 34 15 5 ad19cc0c
1 0 31 36 5 5 d0ec059d
1 1 33 41 5 7 d7151634
26 0 42 44 22 11 e0308d21
26 1 42 43 23 10 a53271c1
87 0 41 44 22 11 f3ffe445
87 1 41 43 23 10 43bdd679
72 0 41 44 22 11 f6f81267
72 1 41 43 23 10 9b058b13
178 0 41 44 22 11 62e3bb42
178 1 41 43 23 10 a82bbbb8
73 0 43 25 10 13 e887dd17
73 1 43 26 10 14 d2e25662
106 0 45 24 12 11 21b47dcf
106 1 44 23 11 10 29d4cc1d
24 0 21 26 5 7 59a4dd64
24 1 25 27 6 9 8a241677
30 0 27 29 9 15 8d43582b
30 1 27 28 8 17 2edee2b1
31 0 17 27 4 13 5cfed33e
31 1 17 26 3 15 4508ec9e
74 0 28 31 9 17 8fdb6987
74 1 28 31 9 17 d7a7e35d
171 0 28 31 9 17 fd7f97b2
171 1 28 31 9 17 53bd4d68
25 0 49 24 42 1 25dfc1a
25 1 31 23 30 0 207ee78a
25 2 45 23 44 0 1be441a0
70 0 49 24 42 1 a0ba64da
70 1 31 23 30 0 61e8a5ea
70 2 45 24 44 0 3df396ee
47 0 50 24 42 1 367d66c7
47 1 30 22 29 0 2d5d5049
47 2 45 23 44 0 8b7c14e9
176 0 17 12 2 21 5ca2e80b
176 1 19 21 3 21 81cda982
176 2 17 12 2 21 d39f6caf
176 3 19 21 4 21 c7eb6bf2
176 4 17 12 2 21 19dbff9d
176 5 19 21 4 21 8c25e496
4 0 21 19 5 8 ba573669
4 1 13 18 2 7 e378e715
4 2 21 19 5 8 35cc5ab2
4 3 13 18 2 7 65530177
4 4 21 19 5 8 a9c297dd
4 5 13 18 2 7 99891a0b
6 0 23 23 17 1 30564964
7 0 49 35 19 2 efeb7351
7 1 52 37 19 4 ffed1d86
7 2 29 35 7 2 160e5b0d
7 3 34 37 10 4 c51f9ae4
7 4 40 34 21 1 aedc8f09
7 5 43 37 22 4 3653107e
10 0 18 5 8 4 eb03c225
10 1 20 5 10 4 65770a00
13 0 43 83 10 5 f7bf014b
13 1 43 83 10 5 36be99a1
13 2 43 83 10 5 db801da9
14 0 45 84 12 6 df65a945
14 1 45 84 12 6 64d7688e
14 2 45 84 12 6 39cd736e
20 0 31 31 10 13 3ac6b3e8
35 0 19 19 16 16 3c0e7a12
49 0 46 112 32 65 60f556fe
57 0 31 37 6 4 b9db54d1
57 1 35 41 9 7 756d646f
57 2 38 21 11 6 a3b04d3
57 3 45 22 14 8 b7e7d96d
57 4 35 20 10 6 b278d2c
57 5 40 21 13 8 6ae10f3b
57 6 35 21 11 6 f8fbd38
57 7 39 22 14 8 be24504e
58 0 43 29 10 17 d17db82c
58 1 43 28 10 16 20688828
59 0 17 16 3 8 7d9d1e36
59 1 18 16 3 11 42ddeda8
60 0 42 43 22 11 36b26b82
60 1 42 43 23 10 a003891c
107 0 36 36 33 33 5db6083e
108 0 52 51 28 46 e58ea904
128 0 21 19 5 10 979b8ac9
128 1 13 15 1 8 ec54dfbc
128 2 18 17 4 10 94f7586e
128 3 13 15 1 8 eef7d8b7
128 4 18 17 4 10 2335e135
128 5 13 15 1 8 6bebba06
130 0 49 35 19 2 dd008a67
130 1 52 37 19 4 8ed926ef
130 2 29 35 7 2 e7d08fa0
130 3 34 37 10 4 e4815eca
130 4 42 34 21 1 3a584789
130 5 43 37 22 4 a22e6261
131 0 49 35 20 2 ebc4040f
131 1 52 37 18 4 aa562668
131 2 29 35 7 3 5489de55
131 3 34 37 10 3 7c04eef5
131 4 42 34 22 1 74bacdd3
131 5 43 37 21 4 a904ae5e`.split('\n').map(line=>{
    const [id,n,w,h,x,y,hash]=line.split(' ');
    return ['doll'+id+'_'+n,[+w,+h,+x,+y,hash]];
}));
assert.equal(layers.size,402);
const spells=new Map(`33 0 44 16 43 15 7bdfe321
33 1 44 16 43 15 c5647c62
33 2 44 16 43 15 c029fc82
33 3 44 16 43 15 408a0896
33 4 44 16 43 15 f228b265
33 5 44 16 43 15 eb5a4354
33 6 44 16 43 15 3f1d5d69
33 7 44 16 43 15 beadec5d
33 8 44 16 43 15 97aa85ae
34 0 44 16 43 15 1aa3923e
34 1 44 16 43 15 1a7bd08d
34 2 44 16 43 15 18ce9c85
34 3 44 16 43 15 8f45d618
34 4 44 16 43 15 104522b8
34 5 44 16 43 15 1b9ad517
34 6 44 16 43 15 74216147
34 7 44 16 43 15 1766dcd7
34 8 44 16 43 15 f545f0cc
35 0 44 16 43 15 fd8af546
35 1 44 16 43 15 85135c84
35 2 44 16 43 15 52281192
35 3 44 16 43 15 18c481f0
35 4 44 16 43 15 47fccd2e
35 5 44 16 43 15 55d2bed9
35 6 44 16 43 15 547d6122
35 7 44 16 43 15 709da661
35 8 44 16 43 15 8a77749f
36 0 44 16 43 15 68a35a70
36 1 44 16 43 15 e5d1d792
36 2 44 16 43 15 21d68d65
36 3 44 16 43 15 f05fbd85
36 4 44 16 43 15 f7e79859
36 5 44 16 43 15 31a981d6
36 6 44 16 43 15 867336e9
36 7 44 16 43 15 68f2a19
36 8 44 16 43 15 ade97d51
37 0 44 16 43 15 3b616b5f
37 1 44 16 43 15 e0e05059
37 2 44 16 43 15 6056127f
37 3 44 16 43 15 9e568c7a
37 4 44 16 43 15 bca26550
37 5 44 16 43 15 287fe28c
37 6 44 16 43 15 36b3bc24
37 7 44 16 43 15 fd86c438
37 8 44 16 43 15 190c6507
38 0 44 16 43 15 841c5a9c
38 1 44 16 43 15 8b443744
38 2 44 16 43 15 18ed407f
38 3 44 16 43 15 49e0deb7
38 4 44 16 43 15 f6dc8096
38 5 44 16 43 15 2f17726e
38 6 44 16 43 15 519ae1e5
38 7 44 16 43 15 c8cc8b1c
38 8 44 16 43 15 9e87595
39 0 44 16 43 15 f4a116e7
39 1 44 16 43 15 baae0627
39 2 44 16 43 15 a813ef2f
39 3 44 16 43 15 93ad48ab
39 4 44 16 43 15 56753435
39 5 44 16 43 15 bb359d1b
39 6 44 16 43 15 e9cae637
39 7 44 16 43 15 fe63a0de
39 8 44 16 43 15 2a1ba10c
40 0 44 16 43 15 414b7d8c
40 1 44 16 43 15 b0eb1d4c
40 2 44 16 43 15 cf5ef29b
40 3 44 16 43 15 95bb7314
40 4 44 16 43 15 6b43d194
40 5 44 16 43 15 c2367ec9
40 6 44 16 43 15 71c87c54
40 7 44 16 43 15 5f2f926c
40 8 44 16 43 15 db814094
41 0 96 92 44 10 a697b84d
41 1 96 92 44 10 5d234943
41 2 96 92 44 10 43215c7e
41 3 96 92 44 10 299bf269
42 0 8 79 7 78 52151044
42 1 8 79 7 78 95636b63
42 2 8 79 7 78 b54e4b03
42 3 8 79 7 78 6274d383
42 4 8 79 7 78 2561fc33
43 0 160 105 0 0 ce7b3ab5
44 0 7 7 6 6 50093b57
45 0 7 7 6 6 63059b7f`.split('\n').map(row=>{
    const [id,n,w,h,x,y,hash]=row.split(' ');
    return ['gump'+id+'_'+n,[+w,+h,+x,+y,hash]];
}));
assert.equal(spells.size,84);
const charts=new Map([['chart0_0',[204,204,101,101,'1bcfa9ed']],['chart0_1',[204,204,101,101,'d21e81f1']]]);
const keys=new Set([...panels.keys(),...layers.keys(),...spells.keys(),...charts.keys()]);
// Check the knuckles in slot coordinates. The grip must remain visible on
// both sides of the hand even when a broad blade or bow crosses the arm.
const grips=new Map([
    ['doll76_0',[-3.5,-3.5,-7,-7,0,0]],    // magic sword
    ['doll139_0',[13,-5,6,-12,20,2]],      // two hands on the Black Sword
    ['doll193_1',[-7,6,-12,1,-4,9]],       // main gauche in the off hand
    ['doll103_0',[-3,-3,-6,-11,0,7]],      // spear
    ['doll174_0',[-6,-7,-9,-17,-3,3]],     // death scythe
    ['doll17_0',[-3,-3,-7,-10,0,3]],       // bow
    ['doll194_0',[-3,-3,-5,-11,-3,5]]      // musket
]);
for(const [id,count] of [[2,2],[7,2],[24,2],[25,2],[46,2],[12,10],[28,7]])
    for(let n=0;n<count;n++)keys.add('button'+id+'_'+n);

function decode(name,w,h,bpp){
    const png=read(name+'.png');
    assert.equal(png.readUInt32BE(16),w,name);
    assert.equal(png.readUInt32BE(20),h,name);
    assert.equal(png[25],bpp===1?3:6,name);
    const i=png.indexOf('IDAT',33);
    const data=inflateSync(png.subarray(i+4,i+4+png.readUInt32BE(i-4)));
    const stride=1+bpp*w;
    assert.equal(data.length,h*stride);
    for(let y=0;y<h;y++)assert.equal(data[stride*y],0);
    return data;
}
for(const row of rows.filter(r=>!r.startsWith('#'))){
    const [kind,id,n,x,y,hash]=row.split(' '), key=kind+id+'_'+n;
    assert(keys.delete(key),key);
    assert.match(hash,/^[0-9a-f]{1,8}$/);
    if(panels.has(key)){
        const anchor=key==='journal16_0'?-1:0;
        assert.deepEqual([+x,+y,hash],[anchor,anchor,panels.get(key)[2]]);
    }
    if(layers.has(key))assert.deepEqual([+x,+y,hash],layers.get(key).slice(2),key);
    if(spells.has(key))assert.deepEqual([+x,+y,hash],spells.get(key).slice(2),key);
    if(charts.has(key))assert.deepEqual([+x,+y,hash],charts.get(key).slice(2),key);
    const [width,height]=panels.get(key)??layers.get(key)??spells.get(key)??charts.get(key)??[+x+1,+y+1];
    const w=width*8,h=height*8;
    const idx=decode(key,w,h,1),rgb=decode('color/'+key,w,h,4);
    let opaque=0,live=0;
    for(let v=0;v<h;v++)for(let u=0;u<w;u++){
        const slot=idx[v*(w+1)+u+1],a=rgb[v*(w*4+1)+u*4+4];
        assert.equal(a,slot===255?0:255,key);
        opaque+=a===255;
        live+=slot>=224&&slot<255;
    }
    if(charts.has(key)){
        assert.equal(opaque,w*h,key+' incomplete map');
        assert.deepEqual([rgb[1],rgb[2],rgb[3]],[0,0,0],key+' missing two-pixel map border');
    }else if(spells.has(key)){
        assert(opaque>50,key);
        if(+id>=33&&+id<=40){
            assert.equal(opaque,w*h,key);
            // Live three-digit availability counts occupy the lower right.
            for(let v=11*8;v<h;v++)for(let u=32*8;u<w;u++)
                assert(rgb[v*(4*w+1)+u*4+1]>145,key+' obstructed count');
        }
    }else if(/^doll(120|122|147|148|198)_/.test(key)){
        // The original polearm pose has an unrelated column of transform
        // slots. A tiny ring should be the only visible object here.
        assert(opaque>=160&&opaque<=9*64,key+' ring area');
        if(n==='4')for(let v=0;v<h;v++)for(let u=4*8;u<w;u++)
            assert.equal(idx[v*(w+1)+u+1],255,key+' stray stripe');
    }else assert(opaque>w*h*(kind==='doll'?.01:.18),key);
    if(/^doll(12[456]|18[5-9]|190)_/.test(key)){
        // Both head poses must cover the eyes and nose inside the open
        // coif. Keep the alternate frame clear above the helmet opening.
        const female=[185,186,187].includes(+id);
        const left=46-x,top=22-y;
        const eyes=((female?23:21)-top)*8;
        for(let v=eyes;v<eyes+4*8;v++)
            for(let u=(48-left)*8;u<(54-left)*8;u++)
                assert.notEqual(idx[v*(w+1)+u+1],255,key+' hole inside visor');
        if(n==='1'){
            for(let v=0;v<((female?20:17)-top)*8;v++)
                for(let u=0;u<w;u++)
                    assert.equal(idx[v*(w+1)+u+1],255,key+' hair above helmet');
        }
    }
    if(grips.has(key)){
        const [cx,cy,ax,ay,bx,by]=grips.get(key);
        function ink(dx,dy,radius){
            const i=(+x+dx)*8,j=(+y+dy)*8;
            let count=0;
            for(let v=Math.max(0,j-radius);v<Math.min(h,j+radius);v++)
                for(let u=Math.max(0,i-radius);u<Math.min(w,i+radius);u++)
                    count+=idx[v*(w+1)+u+1]!==255;
            return count;
        }
        assert.equal(ink(cx,cy,4),0,key+' hidden fingers');
        assert(ink(ax,ay,16)>64&&ink(bx,by,16)>64,key+' disconnected grip');
    }
    if(key==='gump32_0'||key==='gump55_0'||key==='journal16_0'){
        // Notebook coordinates are relative to the gump origin. Its
        // source frame starts one logical pixel down and to the right.
        const pages=key==='journal16_0'?[[35,9,122,130],[173,9,122,130]]:
            key==='gump32_0'?[[35,8,125,130],[173,8,125,130]]:[[51,31,142,118]];
        for(const [left,top,cols,rows] of pages){
            let dark=0;
            for(let j=top*8;j<(top+rows)*8;j++)for(let i=left*8;i<(left+cols)*8;i++){
                const p=j*(w*4+1)+i*4+1;
                assert.equal(rgb[p+3],255,key+' missing parchment');
                if(rgb[p]+rgb[p+1]*2+rgb[p+2]<560)dark++;
            }
            assert(dark<cols*rows*.064,key+' low contrast on page');
        }
    }
    if(key==='journal16_0'){
        // The cover and fittings must sit beneath all four vellum corners.
        for(const x of [34,297])for(const y of [6,141]){
            const p=y*8*(w*4+1)+x*8*4+1;
            assert(rgb[p]>155 && rgb[p+1]>115 && rgb[p+3]===255,'obstructed page corner');
        }
        assert.equal(idx[90*8*(w+1)+12*8+1],255,'stray paper below checkmark');
        assert.notEqual(idx[15*8*(w+1)+12*8+1],255,'missing checkmark tab');
    }
    if(panels.get(key)?.length===9){
        const [,,,left,top,cols,rows,cx,cy]=panels.get(key);
        assert(opaque>w*h*.68 && opaque<w*h*.96,key+' silhouette');
        // An alpha hole in the well would show the world behind the items.
        // Check the entire drop target and the backing of the red check.
        function covered(x,y,dx,dy){
            for(let j=y*8;j<(y+dy)*8;j++)for(let i=x*8;i<(x+dx)*8;i++)
                assert.equal(rgb[j*(4*w+1)+4*i+4],255,key+' uncovered');
        }
        covered(left,top,cols,rows);
        covered(cx-20,cy-20,21,21);
        let light=0;
        for(let j=top*8;j<(top+rows)*8;j++)for(let i=left*8;i<(left+cols)*8;i++){
            const p=j*(4*w+1)+4*i+1;
            light+=(rgb[p]+2*rgb[p+1]+rgb[p+2])/4>90;
        }
        // The drawer alone has a pale wooden floor. Keep the other item
        // wells dark enough for small objects to stand out.
        const fraction=light/(64*cols*rows);
        assert(key==='gump27_0'?fraction>.96:fraction<.01,key+' item contrast');
    }
    const cycles=/^doll(63|120|122|148|170|198)_/.test(key)
        ||['button28_2','button28_6','doll203_0','doll203_1'].includes(key);
    assert.equal(live>0,cycles,key);
    if(cycles&&kind==='doll')assert(live<opaque/2,key+' lost static detail');
    if(kind==='button'&&n==='1')assert(!read('color/'+key+'.png').equals(read('color/button'+id+'_0.png')));
    if(kind==='gump'&&classic.has(+id)){
        // Preserve the clip, including the single transparent cell in 58.
        // Actor_gump draws the changing weight in dark ink at y=120.
        for(let v=0;v<h;++v)for(let u=0;u<w;++u){
            const x=u>>3,y=v>>3,p=v*(4*w+1)+4*u+1;
            const inside=(x>=25&&x<130||y>=96&&y<131)&&!(id==='58'&&x===54&&y===73);
            assert.equal(rgb[p+3],inside?255:0,key);
            if(x>=54&&x<104&&y>=121&&y<127)assert(rgb[p]>175&&rgb[p+1]>118,key+' weight');
            if(x>=35&&x<=50&&((y>=54&&y<=59)||(y>=69&&y<=71))&&rgb[p+2]>rgb[p]+40){
                const dot=x===36&&(y===55||y===70);
                const hand=y===55&&x>=39&&x<=46||y>=56&&y<=58&&x===y-9;
                const finger=y===70&&x>=39&&x<=49;
                assert(dot||hand||finger,key+' blue line outside shape 48');
            }
        }
    }
    if(key==='gump47_0'){
        // Each label has ink at the original row. The changing values are
        // painted separately and must have a clear column on the right.
        for(const start of [17,26,35,46,55,67,76,86,95,104]){
            let dark=0;
            for(let v=start*8;v<(start+7)*8;v++)for(let u=32*8;u<123*8;u++){
                const p=v*(4*w+1)+4*u+1;
                if(rgb[p]<68){
                    assert(u<94*8,'occupied number column');
                    ++dark;
                }
            }
            assert(dark>600,'missing label at '+start);
        }
    }
}
assert.equal(keys.size,0);
const [title,...atlas]=lines('gump-font');
assert.equal(title,'exult-bg-gump-font-4x-v1');
assert.equal(atlas.length,94);
for(const [i,row] of atlas.entries()){
    const [ch,width,hash,bits]=row.split(' ');
    assert.equal(+ch,i+33);
    assert.match(hash,/^[0-9a-f]{1,8}$/);
    assert.equal(bits.length,128*width);
    assert.match(bits,/^[0-9a-f]+$/);
    assert(Buffer.from(bits,'hex').some(Boolean));
}
const [small,...letters]=lines('spell-font');
assert.equal(small,'exult-bg-spell-font-4x-v1');
const codes=new Set();
for(const row of letters){
    const [ch,w,hash,bits]=row.split(' ');
    assert(!codes.has(+ch));
    codes.add(+ch);
    assert.match(hash,/^[a-f0-9]{1,8}$/);
    assert.equal(bits.length,96*w);
    assert(Buffer.from(bits,'hex').some(Boolean));
}
for(const ch of '0123456789FirstSecondThirdFourthFifthSixthSeventhEighthCircle')assert(codes.has(ch.charCodeAt(0)),ch);
for(const [font,h,hash] of [[1,22,'9d587b05'],[3,14,'19015470'],[4,6,'5948e3f7'],[6,14,'9240bf2b']]){
    const [header,...rows]=lines('read-font-'+font);
    assert.equal(header,'exult-bg-read-font-'+font+'-4x-v1');
    const codes=new Map();
    for(const row of rows){
        const [ch,w,source,bits]=row.split(' ');
        assert(!codes.has(+ch)&&+ch>=33&&+ch<=126);
        assert(+w>=1&&+w<=(h===6?9:24));
        assert.match(source,/^[a-f0-9]{1,8}$/);
        assert.equal(bits.length,h*16*w);
        assert.match(bits,/^[a-f0-9]+$/);
        assert(Buffer.from(bits,'hex').some(Boolean));
        codes.set(+ch,{source,bits});
    }
    assert.equal(codes.size,font===4?94:71);
    assert.equal(codes.get(65).source,hash);
    if(font!==4){
        for(const ch of '()*,+-0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz')
            assert(codes.has(ch.charCodeAt(0)),ch);
        for(let ch=65;ch<=90;ch++)assert.notEqual(codes.get(ch).bits,codes.get(ch+32).bits);
    }
}
console.log('Inventory passed. Twelve panels, '+classic.size+' classic illustrations, 27 controls and status frames, '+layers.size+' paperdoll layers, 84 spellbook frames, five reading panels, one notebook, 307 reading glyphs and two Exult minimaps.');
