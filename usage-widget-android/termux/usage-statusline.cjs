// Claude Code 상태줄 스크립트: 사용량(5시간·주간)을 상태줄에 보여주고 Supabase에 올린다.
// 위치: ~/.claude/usage-statusline.js   토큰: ~/.claude/usage-token (한 줄)
const fs = require('fs'), os = require('os'), path = require('path');
const URL_ = 'https://xdnxztytkqemjrjbqnyk.supabase.co/rest/v1/rpc/push_ai_usage';
const KEY = 'sb_publishable_1uKWvxOaHPx_jpYnSdaXGQ_6Qkz28Yd';
const dir = path.join(os.homedir(), '.claude');
const cacheFile = path.join(dir, 'usage-push-cache.json');

let raw = '';
process.stdin.on('data', d => raw += d);
process.stdin.on('end', async () => {
  let j = {};
  try { j = JSON.parse(raw); } catch {}
  const rl = j.rate_limits || {};
  const f = rl.five_hour || {}, w = rl.seven_day || {};
  const pct = v => (typeof v === 'number' ? Math.round(v) + '%' : '-');
  const model = (j.model && j.model.display_name) || 'Claude';
  console.log(`${model} · 5시간 ${pct(f.used_percentage)} · 주간 ${pct(w.used_percentage)}`);

  if (typeof f.used_percentage !== 'number' && typeof w.used_percentage !== 'number') return;
  const body = {
    p_id: 'claude',
    p_five_pct: f.used_percentage ?? null, p_five_reset: f.resets_at ?? null,
    p_week_pct: w.used_percentage ?? null, p_week_reset: w.resets_at ?? null,
  };
  const sig = JSON.stringify(body);
  let cache = {};
  try { cache = JSON.parse(fs.readFileSync(cacheFile, 'utf8')); } catch {}
  // 값이 같으면 5분에 한 번만 올린다
  if (cache.sig === sig && Date.now() - (cache.at || 0) < 5 * 60 * 1000) return;
  let token = '';
  try { token = fs.readFileSync(path.join(dir, 'usage-token'), 'utf8').trim(); } catch { return; }
  try {
    const res = await fetch(URL_, {
      method: 'POST',
      headers: { apikey: KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({ p_token: token, ...body }),
      signal: AbortSignal.timeout(4000),
    });
    if (res.ok) fs.writeFileSync(cacheFile, JSON.stringify({ sig, at: Date.now() }));
  } catch {}
});
