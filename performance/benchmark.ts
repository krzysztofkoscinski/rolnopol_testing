import { check } from 'k6';
import http from 'k6/http';
import type { Options } from 'k6/options';

/**
 * Throughput and latency of the most common reads: fields, marketplace offers and account.
 * Ten virtual users send requests one after another, with no pauses. The warm-up is not measured.
 */

const API_URL = `${__ENV.BASE_URL}/api/v1`;
const WARM_UP_SECONDS = 20;
const MEASURED_SECONDS = 120;
const VIRTUAL_USERS = 10;

export const options: Options = {
  scenarios: {
    warmUp: {
      executor: 'constant-vus',
      vus: VIRTUAL_USERS,
      duration: `${WARM_UP_SECONDS}s`,
    },
    benchmark: {
      executor: 'constant-vus',
      vus: VIRTUAL_USERS,
      duration: `${MEASURED_SECONDS}s`,
      // Starts a little later, so that the last warm-up requests do not overlap
      startTime: `${WARM_UP_SECONDS + 5}s`,
    },
  },
  // k6 reports a metric for a single scenario only if it has a threshold
  thresholds: {
    'http_req_failed{scenario:benchmark}': ['rate<0.01'],
    'http_req_duration{scenario:benchmark}': ['p(99)>0'],
    'http_reqs{scenario:benchmark}': ['count>0'],
  },
  summaryTrendStats: ['p(50)', 'p(95)', 'p(99)'],
};

function headers(token?: string): Record<string, string> {
  return {
    'Content-Type': 'application/json',
    'X-Synthetic-Test': 'true',
    // Skips the general rate limit, as in the Playwright tests
    'X-Synthetic-Token': __ENV.SYNTHETIC_TOKEN ?? '',
    ...(token ? { token } : {}),
  };
}

export function setup() {
  const user = {
    email: `benchmark.${Date.now()}@example.com`,
    password: 'Benchmark123',
    displayedName: 'Benchmark User',
  };
  const response = http.post(`${API_URL}/register`, JSON.stringify(user), { headers: headers() });
  if (response.status !== 201) {
    throw new Error(`Registration failed with HTTP ${response.status}: ${response.body as string}`);
  }
  const token = response.json('data.token') as string;

  for (const area of [5, 10, 15]) {
    http.post(`${API_URL}/fields`, JSON.stringify({ name: `Field ${area}`, area }), { headers: headers(token) });
  }
  return { token };
}

export default function ({ token }: ReturnType<typeof setup>) {
  for (const path of ['fields', 'marketplace/offers', 'financial/account']) {
    const response = http.get(`${API_URL}/${path}`, { headers: headers(token), tags: { name: path } });
    check(response, { 'status is 200': ({ status }) => status === 200 });
  }
}

interface Summary {
  metrics: Record<string, { values: Record<string, number> } | undefined>;
}

/** Prints only the benchmark's results, as JSON. */
export function handleSummary({ metrics }: Summary) {
  const value = (metric: string, statistic: string) =>
    metrics[`${metric}{scenario:benchmark}`]?.values[statistic] ?? NaN;
  const round = (number: number) => Number(number.toFixed(2));

  const result = {
    // k6 divides the count by the time of the whole run, so the rate is calculated here
    requests_per_second: round(value('http_reqs', 'count') / MEASURED_SECONDS),
    p50_ms: round(value('http_req_duration', 'p(50)')),
    p95_ms: round(value('http_req_duration', 'p(95)')),
    p99_ms: round(value('http_req_duration', 'p(99)')),
    failed_requests_percent: round(value('http_req_failed', 'rate') * 100),
  };
  return { stdout: `${JSON.stringify(result, null, 2)}\n` };
}
