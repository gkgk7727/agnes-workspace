package com.agnes.ourcalendar;

import android.content.Context;
import android.content.Intent;
import android.graphics.Color;
import android.view.View;
import android.widget.RemoteViews;
import android.widget.RemoteViewsService;

import org.json.JSONObject;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

public class WidgetListService extends RemoteViewsService {
    @Override
    public RemoteViewsFactory onGetViewFactory(Intent intent) {
        return new Factory(getApplicationContext());
    }

    static final class Factory implements RemoteViewsFactory {
        private static final int DAYS = 14; // 오늘부터 2주
        private static final String[] WEEK = {"월", "화", "수", "목", "금", "토", "일"};
        // 웹앱과 같은 사람별 색 (공주 / 곰 / 우리)
        private static final int[] USER_COLORS = {
                Color.parseColor("#6366F1"), Color.parseColor("#A855F7"), Color.parseColor("#0EA5E9")
        };

        private final Context context;
        private List<Schedule.Row> rows = new ArrayList<>();
        private JSONObject names = new JSONObject();

        Factory(Context context) {
            this.context = context;
        }

        @Override public void onCreate() {}

        @Override
        public void onDataSetChanged() {
            List<Schedule.Event> all = new ArrayList<>(Schedule.parse(Store.get(context, Store.EVENTS, "")));
            all.addAll(Schedule.parse(Store.get(context, Store.LOCAL_EVENTS, "")));
            rows = Schedule.build(all, LocalDate.now(), DAYS);
            try {
                names = new JSONObject(Store.get(context, Store.USER_NAMES, "{}"));
            } catch (Exception e) {
                names = new JSONObject();
            }
        }

        @Override public void onDestroy() { rows.clear(); }

        @Override public int getCount() { return rows.size(); }

        @Override
        public RemoteViews getViewAt(int position) {
            RemoteViews v = new RemoteViews(context.getPackageName(), R.layout.widget_item);
            if (position < 0 || position >= rows.size()) return v;
            Schedule.Row row = rows.get(position);
            LocalDate today = LocalDate.now();

            if (row.header) {
                v.setViewVisibility(R.id.item_header, View.VISIBLE);
                v.setViewVisibility(R.id.item_event, View.GONE);
                String label = row.day.getMonthValue() + "." + row.day.getDayOfMonth()
                        + " (" + WEEK[row.day.getDayOfWeek().getValue() - 1] + ")";
                if (row.day.equals(today)) label += "  오늘";
                else if (row.day.equals(today.plusDays(1))) label += "  내일";
                v.setTextViewText(R.id.item_header, label);
                int dow = row.day.getDayOfWeek().getValue();
                v.setTextColor(R.id.item_header, dow == 7 ? Color.parseColor("#C8403A")
                        : dow == 6 ? Color.parseColor("#2F5DA8") : Color.parseColor("#6E6C66"));
            } else {
                v.setViewVisibility(R.id.item_header, View.GONE);
                v.setViewVisibility(R.id.item_event, View.VISIBLE);
                int u = 1;
                try { u = Integer.parseInt(row.event.user); } catch (Exception ignored) {}
                if (u < 1 || u > 3) u = 1;
                v.setInt(R.id.item_dot, "setColorFilter", USER_COLORS[u - 1]);
                v.setTextViewText(R.id.item_title, row.event.title);
                String who = names.optString(String.valueOf(u), "");
                String note = row.note == null ? "" : row.note;
                String meta = who.isEmpty() ? note : (note.isEmpty() ? who : who + " · " + note);
                v.setTextViewText(R.id.item_meta, meta);
                v.setViewVisibility(R.id.item_meta, meta.isEmpty() ? View.GONE : View.VISIBLE);
            }
            v.setOnClickFillInIntent(R.id.item_root, new Intent());
            return v;
        }

        @Override public RemoteViews getLoadingView() { return null; }
        @Override public int getViewTypeCount() { return 1; }
        @Override public long getItemId(int position) { return position; }
        @Override public boolean hasStableIds() { return false; }
    }
}
