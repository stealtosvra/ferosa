/* Product Views: adds up the views of every product. It gets the products once and the counts as one text ("FL-5 12", one line each), and runs in a
   background thread (app/worker.js). Build: clang++ --target=wasm32 -O3 -nostdlib -fno-builtin -fno-exceptions -fno-rtti -Wl,--no-entry -Wl,--strip-all -o ../app/views.wasm views.cpp */
#define OUT(name) extern "C" __attribute__((export_name(name)))
typedef unsigned char u8; typedef unsigned int u32;
extern u8 __heap_base; static u32 top = 0;
static int n = 0; static u32 *off, *koff, mask; static u8 *text, *keys; static int *slot, *views, *rank, *out, *tmp;
OUT("take") void *take(u32 size) { if (!top) top = (u32)&__heap_base; top = (top + 15) & ~15u; const u32 at = top; top += size;
  const u32 have = __builtin_wasm_memory_size(0) * 65536u; if (top > have) __builtin_wasm_memory_grow(0, (top - have + 65535) / 65536); return (void *)at; }
OUT("mark") u32 mark() { return top; }              // the counts of one round are put after the products …
OUT("back") void back(u32 at) { top = at; }         // … and their room is used again in the next round
struct Places { u32 *off; u8 *text; u32 *koff; u8 *keys; int *views, *out; } P;
OUT("products") Places *products(int count, u32 textSize, u32 keySize) { n = count; off = (u32 *)take((n + 1) * 4); text = (u8 *)take(textSize + 1); koff = (u32 *)take((n + 1) * 4); keys = (u8 *)take(keySize + 1);
  views = (int *)take(n * 4); rank = (int *)take(n * 4); out = (int *)take(n * 4); tmp = (int *)take(n * 4); mask = 1024; while (mask < (u32)n * 2) mask *= 2; slot = (int *)take(mask * 4); mask--; P = {off, text, koff, keys, views, out}; return &P; }

static u32 hash(const u8 *s, const u8 *e) { u32 h = 2166136261u; for (; s < e; s++) h = (h ^ *s) * 16777619u; return h ^ h >> 15; }
static bool equal(const u8 *a, const u8 *b, u32 len) { for (u32 i = 0; i < len; i++) if (a[i] != b[i]) return false; return true; }
static int find(const u8 *s, const u8 *e) { for (u32 h = hash(s, e) & mask;; h = (h + 1) & mask) { const int i = slot[h]; if (i < 0) return -1; if (koff[i + 1] - koff[i] == (u32)(e - s) && equal(keys + koff[i], s, e - s)) return i; } }
template <class F> static void order(int *a, int count, F less) { for (int w = 1; w < count; w *= 2) { for (int i = 0; i < count; i += 2 * w) { int l = i, m = i + w < count ? i + w : count, r = m, e = i + 2 * w < count ? i + 2 * w : count, k = i;
      while (l < m && r < e) tmp[k++] = less(a[r], a[l]) ? a[r++] : a[l++]; while (l < m) tmp[k++] = a[l++]; while (r < e) tmp[k++] = a[r++]; } for (int i = 0; i < count; i++) a[i] = tmp[i]; } }
OUT("ready") void ready() { for (u32 i = 0; i <= mask; i++) slot[i] = -1;
  for (int i = 0; i < n; i++) { const u8 *s = keys + koff[i], *e = keys + koff[i + 1]; if (s == e || find(s, e) >= 0) continue; u32 h = hash(s, e) & mask; while (slot[h] >= 0) h = (h + 1) & mask; slot[h] = i; }
  for (int i = 0; i < n; i++) out[i] = i;
  order(out, n, [](int a, int b) { const u8 *x = text + off[a], *y = text + off[b], *p = text + off[a + 1], *q = text + off[b + 1]; while (x < p && y < q && *x == *y) x++, y++; return x == p ? y < q : y < q && *x < *y; });
  for (int i = 0; i < n; i++) rank[out[i]] = i; }
/* One count. o: all views, products viewed, views of products that are not in the shop any more, lines read */
OUT("count") void count(const u8 *s, u32 size, int *o) { const u8 *e = s + size; for (int i = 0; i < n; i++) views[i] = 0; for (int i = 0; i < 4; i++) o[i] = 0;
  while (s < e) { const u8 *k = s; while (s < e && *s != ' ') s++; const u8 *ke = s++; int v = 0; while (s < e && *s != '\n') { if (*s >= '0' && *s <= '9') v = v * 10 + (*s - '0'); s++; } s++; o[3]++; o[0] += v; const int i = find(k, ke); if (i < 0) o[2] += v; else views[i] += v; }
  for (int i = 0; i < n; i++) if (views[i] > 0) o[1]++; }
static bool holds(const u8 *s, const u8 *e, const u8 *w, int len) { for (e -= len; s <= e; s++) if (*s == *w && equal(s, w, len)) return true; return false; }
/* which: 0 viewed, 1 not viewed yet, 2 all. by: 0 most viewed, 1 name, 2 least viewed. words: pairs of length and letters */
OUT("query") int query(int which, int by, const u8 *words) { int c = 0; for (int i = 0; i < n; i++) { if (which == 0 && views[i] <= 0 || which == 1 && views[i] > 0) continue; bool ok = true;
    for (const u8 *w = words; *w; w += *w + 1) if (!holds(text + off[i], text + off[i + 1], w + 1, *w)) { ok = false; break; } if (ok) out[c++] = i; }
  order(out, c, [&](int a, int b) { const int x = views[a], y = views[b]; return by == 1 || x == y ? rank[a] < rank[b] : by == 2 ? x < y : x > y; }); return c; }
