package com.agnes.aiusage;

import android.content.Context;
import android.content.SharedPreferences;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.time.OffsetDateTime;

/** Supabase 의 ai_usage 표에서 Claude 사용량을 가져와 폰에 저장해 둔다. */
public final class Usage {
    static final String URL_ = "https://xdnxztytkqemjrjbqnyk.supabase.co/rest/v1/ai_usage?id=eq.claude&select=*";
    static final String KEY = "sb_publishable_1uKWvxOaHPx_jpYnSdaXGQ_6Qkz28Yd";
    private static final String PREFS = "usage";

    /** 사용량 한 줄. 값이 없으면 NaN / 0. 시각은 epoch 밀리초. */
    public double fivePct = Double.NaN, weekPct = Double.NaN;
    public long fiveReset, weekReset, updatedAt, fetchedAt;
    public String error;

    static SharedPreferences prefs(Context c) {
        return c.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
    }

    /** 서버에서 가져와 저장한다. 실패하면 오류 문구만 저장한다. */
    static void fetch(Context c) {
        SharedPreferences.Editor e = prefs(c).edit();
        try {
            HttpURLConnection con = (HttpURLConnection) new URL(URL_).openConnection();
            con.setConnectTimeout(10000);
            con.setReadTimeout(10000);
            con.setRequestProperty("apikey", KEY);
            con.setRequestProperty("Accept", "application/json");
            int code = con.getResponseCode();
            if (code != 200) throw new Exception("서버 응답 " + code);
            String body = read(con.getInputStream());
            new JSONArray(body); // 형식 확인
            e.putString("json", body).putLong("fetchedAt", System.currentTimeMillis()).remove("error");
        } catch (Exception ex) {
            e.putString("error", "불러오기 실패");
        }
        e.apply();
    }

    static Usage load(Context c) {
        SharedPreferences p = prefs(c);
        Usage u = new Usage();
        u.error = p.getString("error", null);
        u.fetchedAt = p.getLong("fetchedAt", 0);
        try {
            JSONArray arr = new JSONArray(p.getString("json", "[]"));
            if (arr.length() > 0) {
                JSONObject o = arr.getJSONObject(0);
                u.fivePct = o.isNull("five_pct") ? Double.NaN : o.getDouble("five_pct");
                u.weekPct = o.isNull("week_pct") ? Double.NaN : o.getDouble("week_pct");
                u.fiveReset = time(o, "five_reset");
                u.weekReset = time(o, "week_reset");
                u.updatedAt = time(o, "updated_at");
            }
        } catch (Exception ignored) {
        }
        return u;
    }

    private static long time(JSONObject o, String k) {
        try {
            if (o.isNull(k)) return 0;
            return OffsetDateTime.parse(o.getString(k)).toInstant().toEpochMilli();
        } catch (Exception e) {
            return 0;
        }
    }

    private static String read(InputStream in) throws Exception {
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        byte[] buf = new byte[4096];
        int n;
        while ((n = in.read(buf)) > 0) out.write(buf, 0, n);
        in.close();
        return out.toString("UTF-8");
    }
}
