package com.agnes.ourcalendar;

import android.content.Context;
import android.content.SharedPreferences;

import androidx.annotation.NonNull;
import androidx.work.Worker;
import androidx.work.WorkerParameters;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.util.Iterator;

/**
 * Firebase(실시간 데이터베이스)에서 공유 일정을 받아 위젯에 반영한다.
 * 공유코드와 주소는 앱이 폰 안에 저장해 둔 값만 쓴다.
 */
public class SyncWorker extends Worker {

    public SyncWorker(@NonNull Context context, @NonNull WorkerParameters params) {
        super(context, params);
    }

    @NonNull
    @Override
    public Result doWork() {
        Context c = getApplicationContext();
        String db = Store.get(c, Store.DB_URL, "");
        String code = Store.get(c, Store.SHARE_CODE, "");
        if (db.isEmpty() || code.isEmpty()) {
            CalendarWidgetProvider.renderAll(c);
            return Result.success();
        }
        try {
            String base = db.replaceAll("/+$", "") + "/calendars/"
                    + URLEncoder.encode(code, "UTF-8").replace("+", "%20");
            String eventsJson = get(base + "/events.json");
            String namesJson = get(base + "/userNames.json");

            SharedPreferences.Editor ed = Store.prefs(c).edit();
            ed.putString(Store.EVENTS, slim(eventsJson));
            if (namesJson != null && namesJson.trim().startsWith("{")) {
                ed.putString(Store.USER_NAMES, namesJson.trim());
            }
            ed.putLong(Store.LAST_SYNC, System.currentTimeMillis());
            ed.remove(Store.LAST_ERROR);
            ed.apply();
            CalendarWidgetProvider.renderAll(c);
            return Result.success();
        } catch (Exception e) {
            Store.prefs(c).edit().putString(Store.LAST_ERROR, String.valueOf(e.getMessage())).apply();
            CalendarWidgetProvider.renderAll(c); // 받아오기 실패해도 저장해 둔 일정은 그대로 보여준다
            return getRunAttemptCount() < 2 ? Result.retry() : Result.success();
        }
    }

    private static String get(String address) throws Exception {
        HttpURLConnection con = (HttpURLConnection) new URL(address).openConnection();
        con.setConnectTimeout(15000);
        con.setReadTimeout(30000);
        try {
            int status = con.getResponseCode();
            if (status != 200) throw new Exception("HTTP " + status);
            try (InputStream in = con.getInputStream()) {
                ByteArrayOutputStream out = new ByteArrayOutputStream();
                byte[] buf = new byte[16384];
                int n;
                while ((n = in.read(buf)) > 0) out.write(buf, 0, n);
                return out.toString(StandardCharsets.UTF_8.name());
            }
        } finally {
            con.disconnect();
        }
    }

    /** 사진·메모는 빼고 위젯에 필요한 값만 남긴다. */
    static String slim(String json) throws Exception {
        if (json == null) return "[]";
        String t = json.trim();
        if (t.isEmpty() || t.equals("null")) return "[]";
        JSONArray src;
        if (t.startsWith("{")) {
            src = new JSONArray();
            JSONObject obj = new JSONObject(t);
            for (Iterator<String> it = obj.keys(); it.hasNext(); ) src.put(obj.opt(it.next()));
        } else {
            src = new JSONArray(t);
        }
        JSONArray out = new JSONArray();
        String[] keep = {"id", "date", "endDate", "title", "user", "repeat", "category", "isDday"};
        for (int i = 0; i < src.length(); i++) {
            JSONObject o = src.optJSONObject(i);
            if (o == null) continue;
            JSONObject s = new JSONObject();
            for (String k : keep) if (o.has(k)) s.put(k, o.get(k));
            out.put(s);
        }
        return out.toString();
    }
}
