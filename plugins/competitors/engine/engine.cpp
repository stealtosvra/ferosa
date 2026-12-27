/* The Competitors engine: searches, filters, sorts and adds up a price report. It runs in a background thread (app/worker.js), so the page never waits.
   Build: clang++ --target=wasm32 -O3 -nostdlib -fno-exceptions -fno-rtti -Wl,--no-entry -Wl,--strip-all -o ../app/engine.wasm engine.cpp */
#define OUT(name) extern "C" __attribute__((export_name(name)))
typedef unsigned char u8; typedef unsigned int u32;
extern u8 __heap_base; static u32 top = 0;
static const double NONE = -1;   // no price
struct Table { int n; double *price, *p, *par, *pct; u8 *res; int *cat; u32 *off; u8 *text; u32 *koff; u8 *keys; int *rank, *out, *tmp; } T[2];

OUT("take") void *take(u32 size) {   // memory is only ever added: one engine per report
  if (!top) top = (u32)&__heap_base; top = (top + 15) & ~15u; const u32 at = top; top += size;
  const u32 have = __builtin_wasm_memory_size(0) * 65536u; if (top > have) __builtin_wasm_memory_grow(0, (top - have + 65535) / 65536);
  return (void *)at; }
OUT("table") void *table(int t, int n, u32 text, u32 keys) { Table &x = T[t]; x.n = n;
  x.price = (double *)take(n * 8); x.p = (double *)take(n * 8); x.par = (double *)take(n * 8); x.pct = (double *)take(n * 8); x.res = (u8 *)take(n); x.cat = (int *)take(n * 4);
  x.off = (u32 *)take((n + 1) * 4); x.text = (u8 *)take(text); x.koff = (u32 *)take((n + 1) * 4); x.keys = (u8 *)take(keys);
  x.rank = (int *)take(n * 4); x.out = (int *)take(n * 4); x.tmp = (int *)take(n * 4); return &x; }

template <class F> static void order(int *a, int *b, int n, F less) {   // merge sort: equal rows keep their place
  for (int w = 1; w < n; w *= 2) { for (int i = 0; i < n; i += 2 * w) { int l = i, m = i + w < n ? i + w : n, r = m, e = i + 2 * w < n ? i + 2 * w : n, k = i;
      while (l < m && r < e) b[k++] = less(a[r], a[l]) ? a[r++] : a[l++]; while (l < m) b[k++] = a[l++]; while (r < e) b[k++] = a[r++]; }
    for (int i = 0; i < n; i++) a[i] = b[i]; } }
static bool digit(u8 c) { return c >= '0' && c <= '9'; }
static int natural(const u8 *a, const u8 *ae, const u8 *b, const u8 *be) {   // "6mm" before "10mm"
  while (a < ae && b < be) {
    if (digit(*a) && digit(*b)) { while (a < ae && *a == '0') a++; while (b < be && *b == '0') b++; const u8 *x = a, *y = b; while (a < ae && digit(*a)) a++; while (b < be && digit(*b)) b++;
      if (a - x != b - y) return a - x < b - y ? -1 : 1; for (; x < a; x++, y++) if (*x != *y) return *x < *y ? -1 : 1; }
    else { if (*a != *b) return *a < *b ? -1 : 1; a++; b++; } }
  return a < ae ? 1 : b < be ? -1 : 0; }
OUT("names") void names(int t) { Table &x = T[t]; for (int i = 0; i < x.n; i++) x.out[i] = i;
  order(x.out, x.tmp, x.n, [&](int a, int b) { return natural(x.keys + x.koff[a], x.keys + x.koff[a + 1], x.keys + x.koff[b], x.keys + x.koff[b + 1]) < 0; });
  for (int i = 0; i < x.n; i++) x.rank[x.out[i]] = i; }

static bool holds(const u8 *s, const u8 *e, const u8 *w, int n) { for (e -= n; s <= e; s++) if (*s == *w) { int k = 1; while (k < n && s[k] == w[k]) k++; if (k == n) return true; } return false; }
/* only: 0 dearer, 1 cheaper, 2 level, 3 pack size missing, 4 no match, 9 all. cat: -1 all. words: pairs of length and letters, ends with length 0.
   by: 0 compared first, 1 name, 2 lowest price, 3 highest price, 4 you are dearest, 5 you are cheapest. The rows found are in table.out */
OUT("query") int query(int t, int only, int cat, int by, const u8 *words) { Table &x = T[t]; int n = 0;
  for (int i = 0; i < x.n; i++) { if ((only != 9 && x.res[i] != only) || (cat >= 0 && x.cat[i] != cat)) continue;
    bool fits = true; for (const u8 *w = words; *w; w += *w + 1) if (!holds(x.text + x.off[i], x.text + x.off[i + 1], w + 1, *w)) { fits = false; break; }
    if (fits) x.out[n++] = i; }
  auto group = [&](int i) { return x.res[i] < 3 ? 0 : x.res[i] - 2; };
  auto value = [&](int i) -> double { switch (by) { case 0: return group(i); case 2: return x.price[i] == NONE ? 1e9 : x.price[i]; case 3: return x.price[i] == NONE ? 0 : -x.price[i]; case 4: return x.res[i] > 2 ? 9 : -x.pct[i]; case 5: return x.res[i] > 2 ? 1e9 : x.pct[i]; } return 0; };
  order(x.out, x.tmp, n, [&](int a, int b) { const double p = value(a), q = value(b); return p != q ? p < q : x.rank[a] < x.rank[b]; });
  return n; }
/* What happens with an amount taken off all my prices: dearer, cheaper, level, too cheap for it, beaten of the dearer ones, dearer now */
OUT("tally") void tally(double off, int *o) { Table &x = T[0]; for (int i = 0; i < 6; i++) o[i] = 0;
  for (int i = 0; i < x.n; i++) { if (x.res[i] > 2) continue; if (!x.res[i]) o[5]++; const double n = __builtin_floor((x.p[i] - off) * 100 + .5) / 100, f = n / x.par[i];
    if (n <= 0) { o[3]++; continue; } o[f > 1.05 ? 0 : f < .95 ? 1 : 2]++; if (!x.res[i] && x.par[i] - n > .004) o[4]++; } }
