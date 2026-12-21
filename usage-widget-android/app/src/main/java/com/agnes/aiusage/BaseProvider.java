package com.agnes.aiusage;

import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.Context;
import android.content.Intent;
import android.os.Bundle;

/** 홈 화면 위젯과 커버 화면 위젯이 함께 쓰는 동작. */
public abstract class BaseProvider extends AppWidgetProvider {
    static final String ACTION_REFRESH = "com.agnes.aiusage.REFRESH";

    @Override
    public void onUpdate(Context c, AppWidgetManager m, int[] ids) {
        for (int id : ids) WidgetRenderer.render(c, m, id, getClass());
        RefreshWorker.schedule(c);
        RefreshWorker.now(c);
    }

    @Override
    public void onAppWidgetOptionsChanged(Context c, AppWidgetManager m, int id, Bundle o) {
        WidgetRenderer.render(c, m, id, getClass());
    }

    @Override
    public void onReceive(Context c, Intent i) {
        super.onReceive(c, i);
        if (ACTION_REFRESH.equals(i.getAction())) {
            Usage.prefs(c).edit().putString("error", "새로고침 중…").apply();
            WidgetRenderer.updateAll(c);
            RefreshWorker.now(c);
        }
    }
}
