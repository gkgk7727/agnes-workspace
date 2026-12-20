package com.agnes.ourcalendar;

import android.content.Context;
import android.content.res.Configuration;
import android.graphics.Color;
import android.os.Build;
import android.widget.RemoteViews;

/**
 * 위젯 테마: 0 자동(폰의 다크 모드 설정을 따름) / 1 블랙 / 2 라이트.
 * 위젯 위쪽 버튼을 누를 때마다 차례로 바뀌고, 모든 위젯에 함께 적용된다.
 */
final class Theme {
    static final String KEY = "widget_theme";
    static final String ACTION_CYCLE = "com.agnes.ourcalendar.THEME_CYCLE";
    private static final String[] LABELS = {"자동", "블랙", "라이트"};

    // 각 항목: {자동, 블랙, 라이트}
    static final int[] TEXT = {R.color.w_text_auto, R.color.w_text_dark, R.color.w_text_light};
    static final int[] SUB = {R.color.w_sub_auto, R.color.w_sub_dark, R.color.w_sub_light};
    static final int[] SUN = {R.color.w_sun_auto, R.color.w_sun_dark, R.color.w_sun_light};
    static final int[] SAT = {R.color.w_sat_auto, R.color.w_sat_dark, R.color.w_sat_light};
    static final int[] OUT = {R.color.w_out_auto, R.color.w_out_dark, R.color.w_out_light};
    static final int[] DDAY = {R.color.w_dday_auto, R.color.w_dday_dark, R.color.w_dday_light};
    static final int[] BG = {R.drawable.widget_bg_auto, R.drawable.widget_bg_dark, R.drawable.widget_bg_light};
    static final int[] BTN = {R.drawable.refresh_bg_auto, R.drawable.refresh_bg_dark, R.drawable.refresh_bg_light};
    static final int[] DDAY_BG = {R.drawable.dday_bg_auto, R.drawable.dday_bg_dark, R.drawable.dday_bg_light};
    static final int[] CELL = {R.drawable.cell_bg_auto, R.drawable.cell_bg_dark, R.drawable.cell_bg_light};
    static final int[] TODAY = {R.drawable.cell_today_auto, R.drawable.cell_today_dark, R.drawable.cell_today_light};
    static final int[] HATCH = {R.drawable.hatch_auto, R.drawable.hatch_dark, R.drawable.hatch_light};

    private static final int[] USERS_DARK = {
            Color.parseColor("#818CF8"), Color.parseColor("#C084FC"), Color.parseColor("#38BDF8")};
    private static final int[] USERS_LIGHT = {
            Color.parseColor("#4F46E5"), Color.parseColor("#9333EA"), Color.parseColor("#0284C7")};

    private Theme() {}

    static int mode(Context c) {
        int m = Store.prefs(c).getInt(KEY, 0);
        return m < 0 || m > 2 ? 0 : m;
    }

    static void cycle(Context c) {
        Store.prefs(c).edit().putInt(KEY, (mode(c) + 1) % 3).apply();
    }

    static String label(Context c) {
        return LABELS[mode(c)];
    }

    static boolean dark(Context c) {
        int m = mode(c);
        if (m == 1) return true;
        if (m == 2) return false;
        int night = c.getResources().getConfiguration().uiMode & Configuration.UI_MODE_NIGHT_MASK;
        return night == Configuration.UI_MODE_NIGHT_YES;
    }

    /** 사람별 색 (글씨·점). 1=공주, 2=곰, 3=우리 */
    static int user(Context c, int u) {
        if (u < 1 || u > 3) u = 1;
        return (dark(c) ? USERS_DARK : USERS_LIGHT)[u - 1];
    }

    static int res(Context c, int[] set) {
        return set[mode(c)];
    }

    /**
     * 글씨색을 정한다. 자동 모드에서는 낮·밤 색을 둘 다 넘겨서, 폰이 다크 모드를 바꾸면
     * 홈 화면이 바로 따라가게 한다(안드로이드 12 이상). 매번 값을 넣어야 예전 색이 남지 않는다.
     */
    static void text(RemoteViews v, Context c, int viewId, int[] set, boolean unused) {
        color(v, c, viewId, "setTextColor", c.getColor(set[2]), c.getColor(set[1]));
    }

    /** 사람별 색 점 */
    static void userTint(RemoteViews v, Context c, int viewId, int u) {
        if (u < 1 || u > 3) u = 1;
        color(v, c, viewId, "setColorFilter", USERS_LIGHT[u - 1], USERS_DARK[u - 1]);
    }

    private static void color(RemoteViews v, Context c, int viewId, String method, int light, int dark) {
        int m = mode(c);
        if (m == 0 && Build.VERSION.SDK_INT >= 31) {
            v.setColorInt(viewId, method, light, dark);
        } else {
            v.setInt(viewId, method, dark(c) ? dark : light);
        }
    }

    static void bg(RemoteViews v, Context c, int viewId, int[] set) {
        v.setInt(viewId, "setBackgroundResource", res(c, set));
    }
}
