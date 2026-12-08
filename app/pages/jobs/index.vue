<template>
  <div>
    <div class="box">
      <Search />
    </div>
    <div class="box">

      <DeploymentList :per-page="limit" :total-jobs="jobs ? jobs.totalJobs : null" :next-cursor="jobs?.nextCursor" v-model:page="page"
        v-model:state="state" :loading-jobs="loadingJobs" :jobs="jobs ? jobs.jobs : null">
      </DeploymentList>
    </div>
    <div v-if="!loadingJobs && !jobs">Could not load jobs</div>
  </div>
</template>

<script setup lang="ts">
import { onBeforeUnmount } from 'vue';
import DeploymentList from "~/components/List/DeploymentList.vue";
import Search from "~/components/Search.vue";
const page = ref<JobsPage>(newestJobsPage());
const state: Ref<number | null> = ref(null);
const jobStateMapping: any = {
  0: 'QUEUED',
  1: 'RUNNING',
  2: 'COMPLETED',
  3: 'STOPPED',
};
const limit: Ref<number> = ref(17);
const jobsUrl = computed(() => { return `/api/jobs?limit=${limit.value}${jobsPageQuery(page.value)}${state.value !== null ? `&state=${jobStateMapping[state.value]}` : ''}` })
watch(jobsUrl, () => {
  jobs.value = null
})
const { data: jobs, pending: loadingJobs, refresh: refreshJobs } = await useAPI(jobsUrl, { watch: [jobsUrl] });

// Fetch jobs every 30 seconds with cleanup
const { pause: pauseJobsPolling, resume: resumeJobsPolling } = useIntervalFn(refreshJobs, 30000);

// Cleanup on unmount
onBeforeUnmount(() => {
  pauseJobsPolling();
});
</script>