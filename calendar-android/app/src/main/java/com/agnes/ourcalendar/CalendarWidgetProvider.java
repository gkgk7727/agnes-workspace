package com.agnes.ourcalendar;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.widget.RemoteViews;

import androidx.work.Constraints;
import androidx.work.ExistingPeriodicWorkPolicy;
import androidx.work.ExistingWorkPolicy;
import androidx.work.NetworkType;
import androidx.work.OneTimeWorkRequest;
import androidx.work.PeriodicWorkRequest;
import androidx.work.WorkManager;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.TimeUnit;

public class CalendarWidgetProvider extends AppWidgetProvider {

    static final String ACTION_REFRESH = "com.agnes.ourcalendar.REFRESH";
    private static final String PERIODIC = "calendar-widget-periodic";
    private static final String ONCE = "calendar-widget-once";

    @Override
    public void onUpdate(Context context, AppWidgetManager manager, int[] ids) {
        render(context, manager, ids);
        schedule(context);
    }

    @Override
    public void onEnabled(Context context) {
        schedule(context);
    }

    @Override
    public void onDisabled(Context context) {
        int[] month = AppWidgetManager.getInstance(context)
                .getAppWidgetIds(new ComponentName(context, MonthWidgetProvider.class));
        if (month == null || month.length == 0) {
            WorkManager.getInstance(context).cancelUniqueWork(PERIODIC);
        }
    }

    @Override
    public void onReceive(Context context, Intent intent) {
        super.onReceive(context, intent);
        if (ACTION_REFRESH.equals(intent.getAction())) {
            refreshNow(context);
        } else if (Theme.ACTION_CYCLE.equals(intent.getAction())) {
            Theme.cycle(context);
            renderAll(context);
        }
    }

    static void schedule(Context context) {
        Constraints net = new Constraints.Builder().setRequiredNetworkType(NetworkType.CONNECTED).build();
        PeriodicWorkRequest periodic = new PeriodicWorkRequest.Builder(SyncWorker.class, 30, TimeUnit.MINUTES)
                .setConstraints(net).build();
        WorkManager.getInstance(context)
                .enqueueUniquePeriodicWork(PERIODIC, ExistingPeriodicWorkPolicy.KEEP, periodic);
        refreshNow(context);
    }

    static void refreshNow(Context context) {
        Constraints net = new Constraints.Builder().setRequiredNetworkType(NetworkType.CONNECTED).build();
        OneTimeWorkRequest once = new OneTimeWorkRequest.Builder(SyncWorker.class).setConstraints(net).build();
        WorkManager.getInstance(context).enqueueUniqueWork(ONCE, ExistingWorkPolicy.REPLACE, once);
    }

    /** 저장된 값으로 모든 위젯을 다시 그린다 (네트워크 안 씀). */
    static void renderAll(Context context) {
        MonthWidgetProvider.renderAll(context);
        AppWidgetManager manager = AppWidgetManager.getInstance(context);
        int[] ids = manager.getAppWidgetIds(new ComponentName(context, CalendarWidgetProvider.class));
        if (ids == null || ids.length == 0) return;
        render(context, manager, ids);
        manager.notifyAppWidgetViewDataChanged(ids, R.id.widget_list);
    }

    private static void render(Context context, AppWidgetManager manager, int[] ids) {
        LocalDate today = LocalDate.now();
        String[] week = {"월", "화", "수", "목", "금", "토", "일"};
        String todayText = today.getMonthValue() + "." + today.getDayOfMonth()
                + " " + week[today.getDayOfWeek().getValue() - 1];

        String dbUrl = Store.get(context, Store.DB_URL, "");
        String sub = nextDday(context, today);
        if (dbUrl.isEmpty()) sub = "앱을 열어 실시간 동기화를 연결해 주세요";

        for (int id : ids) {
            RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.widget);
            views.setTextViewText(R.id.widget_date, todayText);
            Theme.bg(views, context, R.id.widget_root, Theme.BG);
            Theme.bg(views, context, R.id.widget_hatch, Theme.HATCH);
            Theme.bg(views, context, R.id.widget_refresh, Theme.BTN);
            Theme.bg(views, context, R.id.widget_theme, Theme.BTN);
            Theme.bg(views, context, R.id.widget_sub, Theme.DDAY_BG);
            Theme.text(views, context, R.id.widget_title, Theme.TEXT, true);
            Theme.text(views, context, R.id.widget_date, Theme.SUB, true);
            Theme.text(views, context, R.id.widget_refresh, Theme.TEXT, true);
            Theme.text(views, context, R.id.widget_theme, Theme.TEXT, true);
            Theme.text(views, context, R.id.widget_sub, Theme.DDAY, true);
            Theme.text(views, context, R.id.widget_empty, Theme.SUB, true);
            views.setTextViewText(R.id.widget_theme, Theme.label(context));
            views.setOnClickPendingIntent(R.id.widget_theme, PendingIntent.getBroadcast(context, 3,
                    new Intent(context, CalendarWidgetProvider.class).setAction(Theme.ACTION_CYCLE),
                    PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE));
            views.setTextViewText(R.id.widget_sub, sub);
            views.setViewVisibility(R.id.widget_sub, sub.isEmpty() ? android.view.View.GONE : android.view.View.VISIBLE);

            Intent svc = new Intent(context, WidgetListService.class);
            svc.putExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, id);
            svc.setData(Uri.parse(svc.toUri(Intent.URI_INTENT_SCHEME)));
            views.setRemoteAdapter(R.id.widget_list, svc);
            views.setEmptyView(R.id.widget_list, R.id.widget_empty);

            PendingIntent open = PendingIntent.getActivity(context, 0,
                    new Intent(context, MainActivity.class),
                    PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
            views.setOnClickPendingIntent(R.id.widget_title, open);
            views.setOnClickPendingIntent(R.id.widget_empty, open);
            // 목록 줄을 누르면 앱이 열린다 (줄마다 fillInIntent를 붙임)
            PendingIntent template = PendingIntent.getActivity(context, 1,
                    new Intent(context, MainActivity.class),
                    PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_MUTABLE);
            views.setPendingIntentTemplate(R.id.widget_list, template);

            Intent refresh = new Intent(context, CalendarWidgetProvider.class).setAction(ACTION_REFRESH);
            PendingIntent refreshPi = PendingIntent.getBroadcast(context, 2, refresh,
                    PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
            views.setOnClickPendingIntent(R.id.widget_refresh, refreshPi);

            manager.updateAppWidget(id, views);
        }
    }

    /** 다가오는 D-day 하나를 머리줄 아래에 보여준다. 예: "세례날 D-113" */
    private static String nextDday(Context context, LocalDate today) {
        List<Schedule.Event> all = new ArrayList<>(Schedule.parse(Store.get(context, Store.EVENTS, "")));
        all.addAll(Schedule.parse(Store.get(context, Store.LOCAL_EVENTS, "")));
        Schedule.Event best = null;
        for (Schedule.Event e : all) {
            if (!e.isDday || e.start.isBefore(today)) continue;
            if (best == null || e.start.isBefore(best.start)) best = e;
        }
        return best == null ? "" : best.title + " " + Schedule.ddayLabel(today, best.start);
    }
}
