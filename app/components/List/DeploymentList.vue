<template>
  <div class="deployment-list-container" ref="containerRef" :style="{ minHeight: dynamicMinHeight }">
  <div class="columns is-vcentered">
    <div class="column is-narrow">
      <h2 class="title" :class="{ 'is-5': small, 'is-4': !small }">
        {{ title ? title : 'Jobs' }}
      </h2>
    </div>
    <div class="column">
      <div class="is-flex is-justify-content-flex-end is-align-items-center is-flex-wrap-wrap list-header-actions">
        <div v-if="jobs && jobs.length && (!small || (totalJobs && totalJobs > perPage))" class="mr-3 has-text-right">
          {{ totalJobs }} jobs
        </div>
        <div class="seg-tabs state-filter my-2">
          <button
            v-for="filter in stateFilters"
            :key="String(filter.state)"
            type="button"
            :class="{ 'is-active': state === filter.state }"
            @click="changeState(filter.state)"
          >
            {{ filter.label }}
          </button>
        </div>
      </div>
    </div>
  </div>

  <div class="table-container">
  <table class="table is-fullwidth is-striped is-hoverable mb-0" :class="{ 'is-small': small }">
    <thead>
      <tr>
        <th>Address</th>
        <th v-if="!small" class="is-hidden-touch">Host</th>
        <th>Started</th>
        <th class="is-hidden-mobile">Duration</th>
        <th v-if="!small" class="is-hidden-touch">Price</th>
        <th v-if="!small" class="is-hidden-touch">GPU</th>
        <th>Status</th>
      </tr>
    </thead>
    <tbody>
      <tr v-if="!jobs">
        <td colspan="5">Loading jobs..</td>
      </tr>
      <tr v-else-if="!jobs.length">
        <td colspan="5">No jobs</td>
      </tr>
      <tr v-for="job in shownJobs" v-else :key="job.address" class="clickable-row" @click="navigateToJob(job.address, $event)" @auxclick="navigateToJob(job.address, $event)">
        <td>
          <NuxtLink :to="`/jobs/${job.address}`" class="clickable-row-link">
            <span class="clickable-row-cell-content is-family-monospace address has-text-black">
              {{ job.address }}
            </span>
          </NuxtLink>
        </td>
        <td v-if="!small" class="is-hidden-touch">
          <div class="clickable-row-cell-content is-family-monospace address">
            <span v-if="job.node.toString() === '11111111111111111111111111111111'">Unclaimed</span>
            <span v-else>
              {{ job.node }}
            </span>
          </div>
        </td>
        <td>
          <span class="clickable-row-cell-content">
            <UseTimeAgo v-if="job.timeStart" v-slot="{ timeAgo }" :time="new Date(job.timeStart * 1000)">
              {{ timeAgo }}
            </UseTimeAgo>
            <span v-else>-</span>
          </span>
        </td>
        <td class="is-family-monospace is-hidden-mobile">
          <span class="clickable-row-cell-content">
            <span v-if="job.timeStart && job.timeEnd" class="duration-cell">
              <SecondsFormatter :seconds="job.timeEnd - job.timeStart" />
              <span v-if="job.timeout" class="max-duration">
                (Max <SecondsFormatter :seconds="job.timeout" :showSeconds="false" />)
              </span>
            </span>
            <span v-else-if="job.timeStart" class="duration-cell">
              <SecondsFormatter :seconds="Math.floor(timestamp / 1000) - job.timeStart" />
              <span v-if="job.timeout" class="max-duration">
                (Max <SecondsFormatter :seconds="job.timeout" :showSeconds="false" />)
              </span>
            </span>
            <span v-else> - </span>
          </span>
        </td>
        <td v-if="!small" class="is-hidden-touch">
          <span class="clickable-row-cell-content">
            <!-- If job is Running (1) or Queued (0), show CURRENT market price -->
            <span v-if="job.state === 1 || job.state === 0">
              <CurrentMarketPrice
                :marketAddressOrData="job.market.toString()"
                :marketsData="testgridMarkets"
                :decimalPlaces="3" />
            </span>
            <!-- If job is Completed (2) or Stopped (3), show HISTORICAL job price -->
            <span v-else>
              <JobPrice
                :job="job"
                :options="{ showPerHour: false, decimalPlaces: 3 }"
                :marketsData="testgridMarkets" />
            </span>
          </span>
        </td>
        <td v-if="!small" class="is-hidden-touch">
          <span class="clickable-row-cell-content">
            <span v-if="
              testgridMarkets.find((tgm: any) => tgm.address === job.market.toString())
            ">
              {{
                testgridMarkets.find((tgm: any) => tgm.address === job.market.toString()).name
              }}
            </span>
            <span v-else class="is-family-monospace address">
              {{ job.market.toString() }}
            </span>
          </span>
        </td>
        <td>
          <div class="clickable-row-cell-content is-flex is-align-items-center">
            <JobStatus
              :status="job.state === 2 && job.jobStatus ? (job.jobStatus === 'success' ? 'SUCCESS' : 'FAILED') : job.state"
              :image-only="small"
            ></JobStatus>
          </div>
        </td>
      </tr>
    </tbody>
  </table>
  </div>
  <nav v-if="totalJobs && totalJobs > perPage" class="pagination is-centered mt-4" role="navigation" aria-label="pagination">
    <ul class="pagination-list">
      <li><button class="pagination-link" :disabled="page.order === 'desc' && index === 0" @click="goTo('desc')">Newest</button></li>
      <li><button class="pagination-link" :disabled="!canGo(page.order === 'desc' ? 'back' : 'forward')" @click="go(page.order === 'desc' ? 'back' : 'forward')">Previous</button></li>
      <li>
        <span class="page-jump">
          Page
          <input v-model.number="jumpInput" class="input is-small" type="number" min="1" :max="totalPages" aria-label="Page number" @keydown.enter.prevent="jumpTo(jumpInput)">
          of {{ totalPages }}
        </span>
      </li>
      <li><button class="pagination-link" :disabled="!canGo(page.order === 'desc' ? 'forward' : 'back')" @click="go(page.order === 'desc' ? 'forward' : 'back')">Next</button></li>
      <li><button class="pagination-link" :disabled="page.order === 'asc' && index === 0" @click="goTo('asc')">Oldest</button></li>
    </ul>
  </nav>
  <p v-if="jumpError" class="help is-danger has-text-centered">{{ jumpError }}</p>
  <progress v-if="loadingJobs" class="progress is-small is-info my-0" max="100"></progress>
  </div>
</template>

<script setup lang="ts">
import type { Job } from '@nosana/sdk';
import { UseTimeAgo } from '@vueuse/components';
import type { PropType } from 'vue';
import { computed, nextTick } from 'vue';
import JobStatus from "~/components/Job/Status.vue";
import JobPrice from "~/components/Job/Price.vue";
import CurrentMarketPrice from "~/components/Market/CurrentPrice.vue";
import SecondsFormatter from "~/components/SecondsFormatter.vue";
import { useAPI } from "~/composables/useAPI";

// Fetch stats data needed for CurrentMarketPrice
const { data: stats, pending: loadingStats } = useAPI('/api/stats');

// Extended job type to include additional properties
interface ExtendedJob extends Omit<Job, 'market' | 'timeout'> {
  market: any;
  address: string;
  usdRewardPerHour: number;
  jobStatus?: string;
  timeout?: number;
}


// Fetch markets data for centralized pricing
const { data: testgridMarkets, pending: loadingTestgridMarkets } = await useAPI('/api/markets', { default: () => [] });


const timestamp = useTimestamp({ interval: 1000 });
const route = useRoute();
const isHostPage = computed(() => route.path.startsWith('/hosts/'));
const props = defineProps({
  jobs: {
    type: Array as PropType<Array<ExtendedJob>>,
    default: undefined,
  },
  states: {
    type: Array<number>,
    default: undefined
  },
  totalJobs: {
    type: Number,
    default: undefined,
  },
  nextCursor: {
    type: String as PropType<string | null>,
    default: null,
  },
  title: {
    type: String,
    default: undefined,
  },
  small: {
    type: Boolean,
    default: false,
  },
  perPage: {
    type: Number,
    required: true,
  },
  loadingJobs: {
    type: Boolean,
    default: false,
  },
  select: {
    type: Boolean,
    default: false,
  },
});
const state = defineModel<number | null>('state', { default: null });

// "All" stays available while there is more than one state to choose from.
const stateFilters = computed(() => {
  const all: Array<{ state: number | null; label: string }> = [
    { state: 2, label: 'Completed' },
    { state: 1, label: 'Running' },
    { state: 0, label: 'Queued' },
    { state: 3, label: 'Stopped' },
  ];
  const shown = all.filter((f) => !props.states || props.states.includes(f.state as number));
  return !props.states || props.states.length >= 2 ? [{ state: null, label: 'All' }, ...shown] : shown;
});
const changeState = (newState: number | null) => {
  goTo(page.value.order);
  state.value = newState;
}
const page = defineModel<JobsPage>('page', { default: newestJobsPage })

// Pages are walked from the newest end (desc) or the oldest end (asc). index counts
// pages from that end; history holds the pages walked through, for going back.
const index = ref(0);
const jumpError = ref('');
const history = ref<Array<{ page: JobsPage; index: number }>>([]);
const totalPages = computed(() => Math.max(1, Math.ceil((props.totalJobs ?? 0) / props.perPage)));
const pageNumber = computed(() => (page.value.order === 'desc' ? index.value + 1 : totalPages.value - index.value));

const show = (next: JobsPage, nextIndex: number, keepHistory = false) => {
  if (!keepHistory) history.value = [];
  jumpError.value = '';
  index.value = nextIndex;
  page.value = next;
};
const goTo = (order: JobsPage['order']) => show({ order, cursor: null, offset: 0 }, 0);

// Pages from the oldest end arrive oldest first; show every page newest first.
const shownJobs = computed(() => (page.value.order === 'asc' && props.jobs ? [...props.jobs].reverse() : props.jobs));

const canGo = (direction: 'forward' | 'back') => (direction === 'forward' ? !!props.nextCursor : index.value > 0);
const go = (direction: 'forward' | 'back') => {
  if (direction === 'forward') {
    history.value.push({ page: page.value, index: index.value });
    show({ ...page.value, cursor: props.nextCursor, offset: 0 }, index.value + 1, true);
  } else {
    const previous = history.value.pop();
    // Without history this page was opened by offset, so the one before it can be too.
    if (previous) show(previous.page, previous.index, true);
    else show({ ...page.value, cursor: null, offset: (index.value - 1) * props.perPage }, index.value - 1);
  }
};

// A page can be opened by number when it is within MAX_JOBS_OFFSET jobs of either end.
const jumpInput = ref(1);
watch(pageNumber, (n) => { jumpInput.value = n; }, { immediate: true });
const jumpTo = (requested: number) => {
  const target = Math.min(Math.max(Math.round(requested) || 1, 1), totalPages.value);
  const fromNewest = target - 1;
  const fromOldest = totalPages.value - target;
  if (fromNewest * props.perPage <= MAX_JOBS_OFFSET) {
    show({ order: 'desc', cursor: null, offset: fromNewest * props.perPage }, fromNewest);
  } else if (fromOldest * props.perPage <= MAX_JOBS_OFFSET) {
    show({ order: 'asc', cursor: null, offset: fromOldest * props.perPage }, fromOldest);
  } else {
    const reach = Math.floor(MAX_JOBS_OFFSET / props.perPage) + 1;
    jumpInput.value = pageNumber.value;
    jumpError.value = `Only the first and last ${reach} pages can be opened by number; use Next and Previous in between.`;
  }
};

// Full-row navigation with support for Ctrl/Cmd/middle-click
const navigateToJob = (address: string, event: MouseEvent) => {
  const url = `/jobs/${address}`;
  // Middle click
  if (event.type === 'auxclick' && (event as MouseEvent).button === 1) {
    window.open(url, '_blank');
    return;
  }
  // Ctrl/Cmd click
  if (event.ctrlKey || event.metaKey) {
    window.open(url, '_blank');
    return;
  }
  // Regular left-click
  navigateTo(url);
};

// Dynamic height management to prevent layout shift during loading
const containerRef = ref<HTMLElement>()
const dynamicMinHeight = ref<string>('auto')

// Capture height before loading starts and maintain it during loading
watch(() => props.loadingJobs, (isLoading, wasLoading) => {
  if (!containerRef.value) return
  
  if (isLoading && !wasLoading) {
    // Loading started - capture current height
    const currentHeight = containerRef.value.offsetHeight
    if (currentHeight > 0) {
      dynamicMinHeight.value = `${currentHeight}px`
    }
  } else if (!isLoading && wasLoading) {
    // Loading finished - reset to auto after a brief delay to ensure smooth transition
    nextTick(() => {
      dynamicMinHeight.value = 'auto'
    })
  }
}, { immediate: true })
</script>

<style lang="scss" scoped>
.table {
  white-space: nowrap;

  .address {
    max-width: 150px;
  }

  &.is-small {
    white-space: normal;
  }
}

@include touch {
  .table {
    white-space: normal;
  }
}

// Columns stack on mobile, so align filters with the title
@media screen and (max-width: 768px) {
  .list-header-actions {
    justify-content: flex-start !important;
  }
}

@include until-widescreen {
  .table {
    font-size: 12px;

    .address {
      max-width: 70px;
      overflow: hidden;
      text-overflow: ellipsis;
    }
  }
}

.clickable-row {
  position: relative;
  z-index: 1;
}

.clickable-row-link {
  position: relative;
  z-index: 2;
  display: block;
  
  &:hover {
    text-decoration: none;
  }
}

.clickable-row-cell-content {
  position: relative;
  z-index: 1;
}

.page-jump {
  display: inline-flex;
  align-items: center;
  gap: 0.4em;
  margin: 0 0.5em;

  .input {
    width: 5.5em;
  }
}

.duration-cell {
  display: inline-flex;
  align-items: baseline;
  gap: 0.35em;
}

.max-duration {
  font-size: 0.85em;
  color: $text-muted;
  white-space: nowrap;
}

// Ensure status icons have proper colors even in small mode
:deep(.status-icon-wrap.status-tag) {
  &.is-info, &.is-info svg { color: $info !important; }
  &.is-success, &.is-success svg { color: $success !important; }
  &.is-warning, &.is-warning svg { color: $warning !important; }
  &.is-danger, &.is-danger svg { color: $danger !important; }
  &.is-dark, &.is-dark svg { color: $status-neutral !important; }
}

.dark-mode {
  :deep(.status-icon-wrap.status-tag) {
    &.is-dark, &.is-dark svg { color: $grey-light !important; }
  }
}
</style> 