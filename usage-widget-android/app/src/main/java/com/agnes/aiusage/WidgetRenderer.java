package com.agnes.aiusage;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.graphics.Paint;
import android.graphics.Path;
import android.graphics.RectF;
import android.os.Bundle;
import android.widget.RemoteViews;

import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.Locale;

/** 위젯 그리기: 큰 %, 이름, 초기화 시각, 막대 + 시간 경과 표시(▲). */
public final class WidgetRenderer {
    private static final long FIVE_H = 5L * 3600_000L, WEEK = 7L * 24 * 3600_000L;

    static void updateAll(Context c) {
        AppWidgetManager m = AppWidgetManager.getInstance(c);
        for (Class<?> k : new Class<?>[]{HomeWidgetProvider.class, CoverWidgetProvider.class}) {
            for (int id : m.getAppWidgetIds(new ComponentName(c, k))) render(c, m, id, k);
        }
    }

    static void render(Context c, AppWidgetManager m, int id, Class<?> provider) {
        Usage u = Usage.load(c);
        long now = System.currentTimeMillis();
        float d = c.getResources().getDisplayMetrics().density;

        Bundle o = m.getAppWidgetOptions(id);
        int wDp = o.getInt(AppWidgetManager.OPTION_APPWIDGET_MAX_WIDTH, 0);
        if (wDp <= 0) wDp = o.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH, 0);
        if (wDp <= 0) wDp = 340;
        int barW = Math.max(120, Math.round((wDp - 28 - 78) * d));

        RemoteViews v = new RemoteViews(c.getPackageName(), R.layout.widget);
        row(v, R.id.pct1, R.id.reset1, R.id.bar1, u.fivePct, u.fiveReset, FIVE_H, now, barW, d, true);
        row(v, R.id.pct2, R.id.reset2, R.id.bar2, u.weekPct, u.weekReset, WEEK, now, barW, d, false);
        v.setTextViewText(R.id.status, status(u, now));

        Intent i = new Intent(c, provider).setAction(BaseProvider.ACTION_REFRESH);
        PendingIntent pi = PendingIntent.getBroadcast(c, id, i,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        v.setOnClickPendingIntent(R.id.root, pi);
        v.setOnClickPendingIntent(R.id.refresh, pi);
        m.updateAppWidget(id, v);
    }

    private static void row(RemoteViews v, int pctId, int resetId, int barId, double pct, long reset,
                            long window, long now, int barW, float d, boolean shortTime) {
        boolean known = !Double.isNaN(pct);
        boolean passed = reset > 0 && reset <= now; // 초기화 시각이 지났으면 새 구간이라 0%
        double p = !known ? 0 : passed ? 0 : Math.max(0, Math.min(100, pct));
        int color = color(p);

        v.setTextViewText(pctId, known ? Math.round(p) + "%" : "-");
        v.setTextColor(pctId, color);

        String r = "";
        if (passed) r = "초기화됨";
        else if (reset > 0) r = new SimpleDateFormat(shortTime ? "HH:mm" : "E HH:mm", Locale.KOREAN).format(new Date(reset));
        v.setTextViewText(resetId, r);

        float elapsed = -1;
        if (reset > 0 && !passed) elapsed = 1f - (float) (reset - now) / window;
        v.setImageViewBitmap(barId, bar(barW, d, (float) p / 100f, color, elapsed));
    }

    static int color(double p) {
        if (p >= 90) return 0xFFF2766B;
        if (p >= 70) return 0xFFF2C14E;
        return 0xFF7DDBAE;
    }

    /** 막대 그림: 위쪽에 둥근 막대, 아래쪽에 지금 시간이 구간의 어디쯤인지 ▲. */
    static Bitmap bar(int w, float d, float frac, int color, float elapsed) {
        int h = Math.round(20 * d);
        Bitmap b = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888);
        Canvas cv = new Canvas(b);
        Paint pt = new Paint(Paint.ANTI_ALIAS_FLAG);
        float bh = 9 * d, r = bh / 2;
        pt.setColor(0xFF283150);
        cv.drawRoundRect(new RectF(0, 0, w, bh), r, r, pt);
        if (frac > 0) {
            pt.setColor(color);
            cv.drawRoundRect(new RectF(0, 0, Math.max(bh, w * frac), bh), r, r, pt);
        }
        if (elapsed >= 0 && elapsed <= 1) {
            float x = Math.max(5 * d, Math.min(w - 5 * d, w * elapsed));
            Path tri = new Path();
            tri.moveTo(x, bh + 3 * d);
            tri.lineTo(x - 5 * d, bh + 10 * d);
            tri.lineTo(x + 5 * d, bh + 10 * d);
            tri.close();
            pt.setColor(0xFFF2F4FA);
            cv.drawPath(tri, pt);
        }
        return b;
    }

    static String status(Usage u, long now) {
        if (u.updatedAt == 0) return u.error != null ? u.error : "아직 받은 값 없음";
        long min = Math.max(0, (now - u.updatedAt) / 60000);
        String ago = min < 1 ? "방금" : min < 60 ? min + "분 전" : min < 1440 ? (min / 60) + "시간 전" : (min / 1440) + "일 전";
        String s = "태블릿 기준 " + ago;
        if (u.error != null) s += " · " + u.error;
        return s;
    }
}
