package com.agnes.ourcalendar;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.graphics.Color;
import android.text.SpannableStringBuilder;
import android.text.Spanned;
import android.text.style.ForegroundColorSpan;
import android.widget.RemoteViews;

import java.time.LocalDate;
import java.time.YearMonth;
import java.util.ArrayList;
import java.util.List;

/** 한 달 전체를 달력 칸으로 보여주는 위젯. ‹ › 로 달을 넘긴다. */
public class MonthWidgetProvider extends AppWidgetProvider {

    static final String ACTION_PREV = "com.agnes.ourcalendar.MONTH_PREV";
    static final String ACTION_NEXT = "com.agnes.ourcalendar.MONTH_NEXT";
    static final String ACTION_TODAY = "com.agnes.ourcalendar.MONTH_TODAY";

    private static final int[] CELL = {R.id.cell_0, R.id.cell_1, R.id.cell_2, R.id.cell_3, R.id.cell_4, R.id.cell_5, R.id.cell_6};
    private static final int[] DAY = {R.id.day_0, R.id.day_1, R.id.day_2, R.id.day_3, R.id.day_4, R.id.day_5, R.id.day_6};
    private static final int[] EV = {R.id.ev_0, R.id.ev_1, R.id.ev_2, R.id.ev_3, R.id.ev_4, R.id.ev_5, R.id.ev_6};
    private static final int[] USER_COLORS = {
            Color.parseColor("#818CF8"), Color.parseColor("#C084FC"), Color.parseColor("#38BDF8")
    };

    @Override
    public void onUpdate(Context context, AppWidgetManager manager, int[] ids) {
        for (int id : ids) render(context, manager, id);
        CalendarWidgetProvider.schedule(context);
    }

    @Override
    public void onDeleted(Context context, int[] ids) {
        for (int id : ids) Store.prefs(context).edit().remove(offsetKey(id)).apply();
    }

    @Override
    public void onReceive(Context context, Intent intent) {
        super.onReceive(context, intent);
        String a = intent.getAction();
        if (Theme.ACTION_CYCLE.equals(a)) {
            Theme.cycle(context);
            CalendarWidgetProvider.renderAll(context);
            return;
        }
        int id = intent.getIntExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, AppWidgetManager.INVALID_APPWIDGET_ID);
        if (id == AppWidgetManager.INVALID_APPWIDGET_ID) return;
        int offset = Store.prefs(context).getInt(offsetKey(id), 0);
        if (ACTION_PREV.equals(a)) offset--;
        else if (ACTION_NEXT.equals(a)) offset++;
        else if (ACTION_TODAY.equals(a)) offset = 0;
        else return;
        Store.prefs(context).edit().putInt(offsetKey(id), offset).apply();
        render(context, AppWidgetManager.getInstance(context), id);
    }

    private static String offsetKey(int id) {
        return "month_offset_" + id;
    }

    static void renderAll(Context context) {
        AppWidgetManager manager = AppWidgetManager.getInstance(context);
        int[] ids = manager.getAppWidgetIds(new ComponentName(context, MonthWidgetProvider.class));
        if (ids == null) return;
        for (int id : ids) render(context, manager, id);
    }

    private static PendingIntent broadcast(Context context, String action, int id, int req) {
        Intent i = new Intent(context, MonthWidgetProvider.class).setAction(action)
                .putExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, id);
        return PendingIntent.getBroadcast(context, id * 10 + req, i,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    static void render(Context context, AppWidgetManager manager, int id) {
        LocalDate today = LocalDate.now();
        int offset = Store.prefs(context).getInt(offsetKey(id), 0);
        YearMonth ym = YearMonth.from(today).plusMonths(offset);

        List<Schedule.Event> all = new ArrayList<>(Schedule.parse(Store.get(context, Store.EVENTS, "")));
        all.addAll(Schedule.parse(Store.get(context, Store.LOCAL_EVENTS, "")));

        RemoteViews root = new RemoteViews(context.getPackageName(), R.layout.widget_month);
        String title = ym.getYear() + "년 " + ym.getMonthValue() + "월";
        if (Store.get(context, Store.DB_URL, "").isEmpty()) title += " · 앱에서 동기화 연결";
        root.setTextViewText(R.id.month_title, title);
        Theme.bg(root, context, R.id.month_root, Theme.BG);
        Theme.bg(root, context, R.id.month_hatch, Theme.HATCH);
        int[] buttons = {R.id.month_prev, R.id.month_next, R.id.month_refresh, R.id.month_theme};
        for (int b : buttons) {
            Theme.bg(root, context, b, Theme.BTN);
            Theme.text(root, context, b, Theme.TEXT, true);
        }
        Theme.text(root, context, R.id.month_title, Theme.TEXT, true);
        int[] wd = {R.id.wd_0, R.id.wd_1, R.id.wd_2, R.id.wd_3, R.id.wd_4, R.id.wd_5, R.id.wd_6};
        for (int i = 0; i < 7; i++) {
            Theme.text(root, context, wd[i], i == 0 ? Theme.SUN : i == 6 ? Theme.SAT : Theme.SUB, true);
        }
        root.setTextViewText(R.id.month_theme, Theme.label(context));
        root.setOnClickPendingIntent(R.id.month_theme, PendingIntent.getBroadcast(context, id * 10 + 4,
                new Intent(context, MonthWidgetProvider.class).setAction(Theme.ACTION_CYCLE),
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE));

        PendingIntent open = PendingIntent.getActivity(context, 0, new Intent(context, MainActivity.class),
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        root.setOnClickPendingIntent(R.id.month_prev, broadcast(context, ACTION_PREV, id, 1));
        root.setOnClickPendingIntent(R.id.month_next, broadcast(context, ACTION_NEXT, id, 2));
        root.setOnClickPendingIntent(R.id.month_title, broadcast(context, ACTION_TODAY, id, 3));
        Intent refresh = new Intent(context, CalendarWidgetProvider.class).setAction(CalendarWidgetProvider.ACTION_REFRESH);
        root.setOnClickPendingIntent(R.id.month_refresh, PendingIntent.getBroadcast(context, 2, refresh,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE));

        root.removeAllViews(R.id.month_grid);
        LocalDate first = ym.atDay(1);
        int lead = first.getDayOfWeek().getValue() % 7; // 일요일 시작
        LocalDate cursor = first.minusDays(lead);
        int weeks = (int) Math.ceil((lead + ym.lengthOfMonth()) / 7.0);

        for (int w = 0; w < weeks; w++) {
            RemoteViews row = new RemoteViews(context.getPackageName(), R.layout.month_week);
            for (int d = 0; d < 7; d++) {
                LocalDate day = cursor;
                boolean inMonth = day.getMonthValue() == ym.getMonthValue();
                row.setTextViewText(DAY[d], String.valueOf(day.getDayOfMonth()));
                int[] dayColor = !inMonth ? Theme.OUT : d == 0 ? Theme.SUN : d == 6 ? Theme.SAT : Theme.TEXT;
                Theme.text(row, context, DAY[d], dayColor, dayColor == Theme.TEXT);
                Theme.bg(row, context, CELL[d], day.equals(today) ? Theme.TODAY : Theme.CELL);

                SpannableStringBuilder sb = new SpannableStringBuilder();
                for (Schedule.Event e : all) {
                    if (!Schedule.matches(e, day)) continue;
                    if (sb.length() > 0) sb.append("\n");
                    int start = sb.length();
                    sb.append(e.title);
                    int u = 1;
                    try { u = Integer.parseInt(e.user); } catch (Exception ignored) {}
                    if (u < 1 || u > 3) u = 1;
                    int c = Theme.user(context, u);
                    if (!inMonth) c = Color.argb(110, Color.red(c), Color.green(c), Color.blue(c));
                    sb.setSpan(new ForegroundColorSpan(c), start, sb.length(), Spanned.SPAN_EXCLUSIVE_EXCLUSIVE);
                }
                row.setTextViewText(EV[d], sb);
                row.setOnClickPendingIntent(CELL[d], open);
                cursor = cursor.plusDays(1);
            }
            root.addView(R.id.month_grid, row);
        }
        manager.updateAppWidget(id, root);
    }
}
