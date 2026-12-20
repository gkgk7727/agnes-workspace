package com.agnes.ourcalendar;

import org.json.JSONArray;
import org.json.JSONObject;

import java.time.LocalDate;
import java.time.format.DateTimeParseException;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.List;

/** 웹앱(index.html)의 eventMatchesDate · calculateDday 를 그대로 옮긴 계산. */
final class Schedule {

    static final class Event {
        String id, title, date, endDate, repeat, user, category;
        boolean isDday;
        LocalDate start, end;
    }

    /** 위젯 목록의 한 줄: 날짜 머리줄이거나 일정 한 건. */
    static final class Row {
        boolean header;
        LocalDate day;
        Event event;
        String note; // 일정 줄 오른쪽 작은 표시 (D-3, 기간 등)
    }

    private Schedule() {}

    static List<Event> parse(String json) {
        List<Event> out = new ArrayList<>();
        if (json == null || json.isEmpty()) return out;
        try {
            JSONArray arr = json.trim().startsWith("{") ? valuesOf(new JSONObject(json)) : new JSONArray(json);
            for (int i = 0; i < arr.length(); i++) {
                JSONObject o = arr.optJSONObject(i);
                if (o == null) continue;
                Event e = new Event();
                e.id = o.optString("id", String.valueOf(i));
                e.title = o.optString("title", "").trim();
                e.date = o.optString("date", "");
                e.endDate = o.optString("endDate", "");
                e.repeat = o.optString("repeat", "none");
                e.user = o.optString("user", "1");
                e.category = o.optString("category", "");
                e.isDday = o.optBoolean("isDday", false);
                try {
                    e.start = LocalDate.parse(e.date);
                } catch (DateTimeParseException ex) {
                    continue;
                }
                try {
                    e.end = e.endDate.isEmpty() ? null : LocalDate.parse(e.endDate);
                } catch (DateTimeParseException ex) {
                    e.end = null;
                }
                if (e.title.isEmpty()) e.title = "(제목 없음)";
                out.add(e);
            }
        } catch (Exception ignored) {
            // 형식이 깨졌으면 빈 목록으로 둔다 (위젯이 멈추지 않게)
        }
        return out;
    }

    /** Firebase는 배열을 {"0":{..},"1":{..}} 로 줄 때가 있다. */
    private static JSONArray valuesOf(JSONObject obj) {
        JSONArray arr = new JSONArray();
        for (java.util.Iterator<String> it = obj.keys(); it.hasNext(); ) {
            Object v = obj.opt(it.next());
            if (v instanceof JSONObject) arr.put(v);
        }
        return arr;
    }

    static boolean matches(Event e, LocalDate day) {
        if (e.end != null && !e.end.isBefore(e.start)) {
            return !day.isBefore(e.start) && !day.isAfter(e.end);
        }
        if (e.start.equals(day)) return true;
        if (e.repeat == null || e.repeat.equals("none") || e.repeat.isEmpty()) return false;
        if (day.isBefore(e.start)) return false;
        switch (e.repeat) {
            case "daily":
                return true;
            case "weekly":
                return day.getDayOfWeek() == e.start.getDayOfWeek();
            case "monthly":
                return day.getDayOfMonth() == e.start.getDayOfMonth();
            case "yearly":
                return day.getDayOfMonth() == e.start.getDayOfMonth()
                        && day.getMonthValue() == e.start.getMonthValue();
            default:
                return false;
        }
    }

    static String ddayLabel(LocalDate today, LocalDate target) {
        long diff = ChronoUnit.DAYS.between(today, target);
        if (diff == 0) return "D-DAY";
        if (diff > 0) return "D-" + diff;
        return "D+" + (-diff);
    }

    /** 오늘부터 days일 동안의 목록. 일정이 있는 날만 머리줄을 단다. */
    static List<Row> build(List<Event> events, LocalDate today, int days) {
        List<Row> rows = new ArrayList<>();
        for (int i = 0; i < days; i++) {
            LocalDate day = today.plusDays(i);
            boolean headerAdded = false;
            for (Event e : events) {
                if (!matches(e, day)) continue;
                if (!headerAdded) {
                    Row h = new Row();
                    h.header = true;
                    h.day = day;
                    rows.add(h);
                    headerAdded = true;
                }
                Row r = new Row();
                r.day = day;
                r.event = e;
                if (e.isDday && e.start.equals(day)) {
                    r.note = ddayLabel(today, e.start);
                } else if (e.end != null && e.end.isAfter(e.start)) {
                    r.note = e.start.getMonthValue() + "." + e.start.getDayOfMonth()
                            + "~" + e.end.getMonthValue() + "." + e.end.getDayOfMonth();
                } else if (e.repeat != null && !e.repeat.equals("none") && !e.repeat.isEmpty()) {
                    r.note = "반복";
                } else {
                    r.note = "";
                }
                rows.add(r);
            }
        }
        return rows;
    }
}
