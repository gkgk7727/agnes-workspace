package com.agnes.ourcalendar;

import android.content.Context;
import android.content.SharedPreferences;

/** 위젯이 쓰는 값을 폰 안(앱 전용 저장소)에만 보관한다. 밖으로 보내지 않는다. */
final class Store {
    private static final String NAME = "widget_store";
    static final String DB_URL = "db_url";
    static final String SHARE_CODE = "share_code";
    static final String EVENTS = "events";           // 공유 일정(사진 뺀 가벼운 목록, JSON 배열)
    static final String LOCAL_EVENTS = "local_events"; // 구글에서 가져온 '내 화면 전용' 일정
    static final String USER_NAMES = "user_names";   // {"1":"공주","2":"곰","3":"우리"}
    static final String LAST_SYNC = "last_sync";     // 마지막으로 Firebase에서 받아온 시각(ms)
    static final String LAST_ERROR = "last_error";

    private Store() {}

    static SharedPreferences prefs(Context c) {
        return c.getApplicationContext().getSharedPreferences(NAME, Context.MODE_PRIVATE);
    }

    static String get(Context c, String key, String fallback) {
        return prefs(c).getString(key, fallback);
    }
}
