package com.agnes.aiusage;

import android.app.Activity;
import android.graphics.Color;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.view.Gravity;
import android.widget.Button;
import android.widget.LinearLayout;
import android.widget.TextView;

/** 앱 화면: 지금 값 보기·새로고침·위젯 놓는 법 안내. */
public class MainActivity extends Activity {
    private TextView info;

    @Override
    protected void onCreate(Bundle s) {
        super.onCreate(s);
        float d = getResources().getDisplayMetrics().density;
        LinearLayout box = new LinearLayout(this);
        box.setOrientation(LinearLayout.VERTICAL);
        int pad = Math.round(24 * d);
        box.setPadding(pad, Math.round(56 * d), pad, pad);

        TextView title = new TextView(this);
        title.setText("AI 사용량");
        title.setTextColor(Color.WHITE);
        title.setTextSize(24);
        box.addView(title);

        info = new TextView(this);
        info.setTextColor(0xFFD5DAE8);
        info.setTextSize(16);
        info.setPadding(0, Math.round(16 * d), 0, Math.round(16 * d));
        box.addView(info);

        Button btn = new Button(this);
        btn.setText("지금 새로고침");
        btn.setOnClickListener(v -> {
            info.setText("불러오는 중…");
            new Thread(() -> {
                Usage.fetch(this);
                WidgetRenderer.updateAll(this);
                new Handler(Looper.getMainLooper()).post(this::show);
            }).start();
        });
        box.addView(btn);

        TextView help = new TextView(this);
        help.setTextColor(0xFF9AA3BC);
        help.setTextSize(14);
        help.setGravity(Gravity.START);
        help.setPadding(0, Math.round(24 * d), 0, 0);
        help.setText("커버 화면에 놓기: 설정 > 커버 화면 > 위젯 에서 'AI 사용량 (커버 화면)'을 켜세요.\n"
                + "홈 화면에 놓기: 홈 화면 빈 곳 길게 누르기 > 위젯 > AI 사용량.\n\n"
                + "숫자는 태블릿에서 Claude Code를 쓸 때 올라온 값이에요. 15분마다 새로 받아요.");
        box.addView(help);

        setContentView(box);
        RefreshWorker.schedule(this);
    }

    @Override
    protected void onResume() {
        super.onResume();
        show();
    }

    private void show() {
        Usage u = Usage.load(this);
        long now = System.currentTimeMillis();
        String five = Double.isNaN(u.fivePct) ? "-" : (u.fiveReset > 0 && u.fiveReset <= now ? "0% (초기화됨)" : Math.round(u.fivePct) + "%");
        String week = Double.isNaN(u.weekPct) ? "-" : (u.weekReset > 0 && u.weekReset <= now ? "0% (초기화됨)" : Math.round(u.weekPct) + "%");
        info.setText("Claude 5시간: " + five + "\nClaude 주간: " + week + "\n" + WidgetRenderer.status(u, now));
    }
}
