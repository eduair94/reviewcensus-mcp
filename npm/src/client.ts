import type { KeyUsage } from './key-usage.js';
import type {
  AppStoreReviewsParams,
  AppStoreReviewsResponse,
  CategoriesResponse,
  CategoryCompaniesParams,
  CategoryCompaniesResponse,
  CategorySearchResponse,
  CategorySummaryResponse,
  CompaniesParams,
  CompaniesResponse,
  CompanyHistoryParams,
  CompanyHistoryResponse,
  CompanyResponse,
  CompanySearchParams,
  CompanySearchResponse,
  CompanySnapshotResponse,
  CompetitorsParams,
  CompetitorsResponse,
  DomainRecordResponse,
  GooglePlayReviewsParams,
  GooglePlayReviewsResponse,
  ReviewCountResponse,
  ReviewsParams,
  ReviewsResponse,
  ScoreMoversParams,
  ScoreMoversResponse,
  SuggestionsResponse,
} from './types.js';

export const BASE_URL = 'https://api.reviewcensus.com';
export const VERSION = '1.0.0';

type Fetch = (url: string, init: RequestInit) => Promise<Response>;
type Query = Record<string, string | number | boolean | Array<string | number> | undefined>;

export interface ReviewCensusOptions {
  /** Default: the variable REVIEWCENSUS_KEY. Free trial key: https://reviewcensus.com/pricing */
  apiKey?: string;
  baseUrl?: string;
  /** Longest wait for one answer, in milliseconds. Default 60000: most pages are read at that moment. */
  timeoutMs?: number;
  /**
   * Times a request is repeated when the API is busy or cannot be reached. Default 2.
   * One that may have been counted is never repeated.
   */
  retries?: number;
  fetch?: Fetch;
}

export interface RequestOptions {
  signal?: AbortSignal;
}

/** A refused or failed request. `code` is the one of the API, or `config`, `network` and `timeout`. */
export class ReviewCensusError extends Error {
  override readonly name = 'ReviewCensusError';

  constructor(
    message: string,
    readonly code: string,
    readonly status?: number,
    options?: ErrorOptions,
  ) {
    super(message, options);
  }
}

/** Trustpilot scores, reviews and company lists. */
export class ReviewCensus {
  /** Requests the key had left at the last answer. */
  requestsLeft: number | null = null;

  readonly #key: string;
  readonly #baseUrl: string;
  readonly #timeoutMs: number;
  readonly #retries: number;
  readonly #fetch: Fetch;

  constructor(options: ReviewCensusOptions = {}) {
    const key = (options.apiKey ?? globalThis.process?.env?.REVIEWCENSUS_KEY ?? '').trim();
    if (!key) {
      throw new ReviewCensusError(
        'Set REVIEWCENSUS_KEY or pass `apiKey`. Free trial key: https://reviewcensus.com/start?plan=trial',
        'config',
      );
    }
    if (!/^[\x21-\x7e]+$/.test(key)) {
      // Sent as it is, the error of `fetch` would show it.
      throw new ReviewCensusError(
        'The key has a space, a line break or another character that keys do not have.',
        'config',
      );
    }
    this.#key = key;
    this.#baseUrl = (options.baseUrl ?? BASE_URL).replace(/\/+$/, '');
    this.#timeoutMs = options.timeoutMs ?? 60_000;
    this.#retries = options.retries ?? 2;
    this.#fetch = options.fetch ?? ((url, init) => fetch(url, init));
  }

  /** Score, star split, categories, contacts and how the company answers negative reviews, read when you ask. */
  company(domain: string, options?: RequestOptions): Promise<CompanyResponse> {
    return this.#get('/trustpilot/company/details', { domain: companyDomain(domain) }, options);
  }

  /** The same company as stored at the last check, with its date in `lastSeenAt`. Faster than `company`. */
  companySnapshot(domain: string, options?: RequestOptions): Promise<CompanySnapshotResponse> {
    const name = encodeURIComponent(companyDomain(domain));
    return this.#get(`/trustpilot/insights/companies/by-domain/${name}`, {}, options);
  }

  /** Score, stars and review count on every day one of them changed. */
  companyHistory(
    domain: string,
    params: CompanyHistoryParams = {},
    options?: RequestOptions,
  ): Promise<CompanyHistoryResponse> {
    return this.#get('/trustpilot/company/history', { ...params, domain: companyDomain(domain) }, options);
  }

  /** Other companies with the same main category, largest first. */
  competitors(domain: string, params: CompetitorsParams = {}, options?: RequestOptions): Promise<CompetitorsResponse> {
    return this.#get('/trustpilot/company/competitors', { ...params, domain: companyDomain(domain) }, options);
  }

  /** Reviews of a company, 20 per page. With a filter the pages end at 100. */
  reviews(domain: string, params: ReviewsParams = {}, options?: RequestOptions): Promise<ReviewsResponse> {
    return this.#get('/trustpilot/feedbacks/filtered', { ...params, domain: companyDomain(domain) }, options);
  }

  /** How many reviews a company has. */
  reviewCount(domain: string, options?: RequestOptions): Promise<ReviewCountResponse> {
    return this.#get('/trustpilot/reviews/count', { domain: companyDomain(domain) }, options);
  }

  /** Companies that match a name or a website. */
  searchCompanies(
    query: string,
    params: CompanySearchParams = {},
    options?: RequestOptions,
  ): Promise<CompanySearchResponse> {
    return this.#get('/trustpilot/businessunits/search', { ...params, query }, options);
  }

  /** Search suggestions for the first letters of a name. */
  suggestions(query: string, options?: RequestOptions): Promise<SuggestionsResponse> {
    return this.#get('/trustpilot/suggestions', { query }, options);
  }

  /** Category ids that match a word. */
  searchCategories(query: string, options?: RequestOptions): Promise<CategorySearchResponse> {
    return this.#get('/trustpilot/categories/search', { query }, options);
  }

  /** The whole category tree, with its ids. */
  categories(options?: RequestOptions): Promise<CategoriesResponse> {
    return this.#get('/trustpilot/categories/all', {}, options);
  }

  /** Companies that Trustpilot lists in a category. */
  categoryCompanies(
    categoryId: string,
    params: CategoryCompaniesParams = {},
    options?: RequestOptions,
  ): Promise<CategoryCompaniesResponse> {
    return this.#get(`/trustpilot/category/${encodeURIComponent(categoryId)}/companies`, { ...params }, options);
  }

  /** How many companies and reviews are on record per category. `limit` goes up to 100. */
  categorySummary(params: { limit?: number } = {}, options?: RequestOptions): Promise<CategorySummaryResponse> {
    return this.#get('/trustpilot/insights/categories/summary', { ...params }, options);
  }

  /** Companies of a category or a country whose score rose or fell most, biggest change first. */
  scoreMovers(params: ScoreMoversParams, options?: RequestOptions): Promise<ScoreMoversResponse> {
    return this.#get('/trustpilot/data/movers', { ...params }, options);
  }

  /** Companies by category, country, score, size and share of negative reviews answered. */
  companies(params: CompaniesParams = {}, options?: RequestOptions): Promise<CompaniesResponse> {
    return this.#get('/trustpilot/data/leads', { ...params }, options);
  }

  /** Age of a domain, registrar, certificate, mail servers and simple warnings. */
  domainRecord(domain: string, options?: RequestOptions): Promise<DomainRecordResponse> {
    return this.#get('/trustpilot/domain/intelligence', { domain: companyDomain(domain) }, options);
  }

  /** Rating and newest reviews of an Android app. `appId` is its package name, as `com.nike.omega`. */
  googlePlayReviews(
    appId: string,
    params: GooglePlayReviewsParams = {},
    options?: RequestOptions,
  ): Promise<GooglePlayReviewsResponse> {
    return this.#get('/trustpilot/google-play/reviews', { ...params, appId }, options);
  }

  /** Rating and newest reviews of an iPhone app. `appId` is the number after `id` in its App Store address. */
  appStoreReviews(
    appId: string | number,
    params: AppStoreReviewsParams = {},
    options?: RequestOptions,
  ): Promise<AppStoreReviewsResponse> {
    return this.#get('/trustpilot/app-store/reviews', { ...params, appId }, options);
  }

  /** Requests left, when the key ends and what it asked in the last 7, 30 or 90 days. Free: it is not counted. */
  usage(params: { days?: 7 | 30 | 90 } = {}, options?: RequestOptions): Promise<KeyUsage> {
    return this.#get('/trustpilot/usage', { ...params }, options);
  }

  async #get<T>(path: string, query: Query, options: RequestOptions = {}): Promise<T> {
    const url = new URL(this.#baseUrl + path);
    for (const [name, value] of Object.entries(query))
      if (value !== undefined) url.searchParams.set(name, String(value));
    for (let attempt = 0; ; attempt += 1) {
      const last = attempt >= this.#retries;
      const timeout = AbortSignal.timeout(this.#timeoutMs);
      const signal = options.signal ? AbortSignal.any([options.signal, timeout]) : timeout;
      let wait = 500 * 2 ** attempt;
      let status: number | undefined;
      try {
        const response = await this.#ask(url.toString(), signal);
        status = response.status;
        const text = await unlessAborted(response.text(), signal);
        const left = response.headers.get('x-requests-left');
        if (left !== null) this.requestsLeft = Number(left);
        if (response.ok) return parsed(text) as T;
        // Only 503 and a 429 that says when to come back are sure to be free. Without retry-after, 429 means that the key
        // has no requests left.
        const seconds = Number(response.headers.get('retry-after') ?? Number.NaN);
        if (last || !(status === 503 || (status === 429 && seconds >= 0))) throw refusal(status, text);
        if (seconds >= 0) wait = Math.min(seconds, 60) * 1000;
      } catch (cause) {
        if (cause instanceof ReviewCensusError || options.signal?.aborted) throw cause;
        // Asked of the signal and not of the error, whose name depends on the `fetch` in use.
        if (timeout.aborted)
          throw new ReviewCensusError(`No answer in ${this.#timeoutMs} ms`, 'timeout', status, { cause });
        // Once the request left, the API may have counted it: asking again would count twice.
        if (last || !neverSent(cause)) {
          const reason =
            status === undefined
              ? `Could not reach the API: ${String(cause)}`
              : 'The answer of the API broke on the way.';
          throw new ReviewCensusError(reason, 'network', status, { cause });
        }
      }
      await sleep(wait, options.signal);
    }
  }

  #ask(url: string, signal: AbortSignal): Promise<Response> {
    return this.#fetch(url, {
      // The API never redirects. Following one would send the key to another address.
      redirect: 'error',
      headers: { accept: 'application/json', 'x-api-key': this.#key, 'user-agent': `reviewcensus-npm/${VERSION}` },
      signal,
    });
  }
}

/** The website of a company out of any address of it, also the one of its Trustpilot page. */
export function companyDomain(domainOrUrl: string): string {
  const address = domainOrUrl
    .trim()
    .toLowerCase()
    .replace(/^[a-z]+:\/\//, '');
  const page = /^(?:[a-z-]+\.)?trustpilot\.com\/review\/([^/?#\s]+)/.exec(address)?.[1];
  const domain = (page ?? address).split(/[/?#]/)[0]!.replace(/^www\.|\.$/g, '');
  if (!/^[^\s.]+(\.[^\s.]+)+$/.test(domain)) {
    throw new ReviewCensusError('That is not the website of a company, such as nike.com.', 'config');
  }
  return domain;
}

/** The answer of `work`, or the reason of the signal: Node 22 can forget the signal while the body of an answer arrives. */
function unlessAborted<T>(work: Promise<T>, signal: AbortSignal): Promise<T> {
  return new Promise((resolve, reject) => {
    if (signal.aborted) reject(signal.reason);
    signal.addEventListener('abort', () => reject(signal.reason), { once: true });
    work.then(resolve, reject);
  });
}

/** Whether the connection did not even open, so the API cannot have counted the request. */
function neverSent(error: unknown): boolean {
  const { code } = ((error as Error | undefined)?.cause ?? {}) as { code?: string };
  return ['ECONNREFUSED', 'ENOTFOUND', 'EAI_AGAIN', 'UND_ERR_CONNECT_TIMEOUT'].includes(code ?? '');
}

/** The JSON of a good answer. It was counted already, so a broken one is an error and not a reason to ask again. */
function parsed(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch (cause) {
    throw new ReviewCensusError('The answer of the API is not valid JSON.', 'network', 200, { cause });
  }
}

function refusal(status: number, text: string): ReviewCensusError {
  try {
    const { error } = JSON.parse(text) as { error: { code: string; message: string } };
    if (error.message) return new ReviewCensusError(error.message, error.code, status);
  } catch {
    // Not our JSON: a proxy on the way answered.
  }
  return new ReviewCensusError(`HTTP ${status}`, 'http', status);
}

function sleep(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    const stop = () => {
      clearTimeout(timer);
      reject(signal?.reason);
    };
    const timer = setTimeout(() => {
      signal?.removeEventListener('abort', stop);
      resolve();
    }, ms);
    if (signal?.aborted) stop();
    else signal?.addEventListener('abort', stop, { once: true });
  });
}
