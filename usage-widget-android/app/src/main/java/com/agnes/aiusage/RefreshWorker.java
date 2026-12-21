package com.agnes.aiusage;

import android.content.Context;

import androidx.annotation.NonNull;
import androidx.work.Constraints;
import androidx.work.ExistingPeriodicWorkPolicy;
import androidx.work.ExistingWorkPolicy;
import androidx.work.NetworkType;
import androidx.work.OneTimeWorkRequest;
import androidx.work.PeriodicWorkRequest;
import androidx.work.WorkManager;
import androidx.work.Worker;
import androidx.work.WorkerParameters;

import java.util.concurrent.TimeUnit;

/** 사용량을 새로 받아 모든 위젯을 다시 그린다. 15분마다 + 새로고침 버튼. */
public class RefreshWorker extends Worker {
    public RefreshWorker(@NonNull Context c, @NonNull WorkerParameters p) {
        super(c, p);
    }

    @NonNull
    @Override
    public Result doWork() {
        Usage.fetch(getApplicationContext());
        WidgetRenderer.updateAll(getApplicationContext());
        return Result.success();
    }

    static void schedule(Context c) {
        Constraints net = new Constraints.Builder().setRequiredNetworkType(NetworkType.CONNECTED).build();
        PeriodicWorkRequest req = new PeriodicWorkRequest.Builder(RefreshWorker.class, 15, TimeUnit.MINUTES)
                .setConstraints(net).build();
        WorkManager.getInstance(c).enqueueUniquePeriodicWork("usage-periodic", ExistingPeriodicWorkPolicy.KEEP, req);
    }

    static void now(Context c) {
        OneTimeWorkRequest req = new OneTimeWorkRequest.Builder(RefreshWorker.class).build();
        WorkManager.getInstance(c).enqueueUniqueWork("usage-now", ExistingWorkPolicy.REPLACE, req);
    }
}
