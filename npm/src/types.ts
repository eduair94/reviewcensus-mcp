/** Page of a list, the first one is 1. */
interface Page {
  page?: number;
}

export interface CompanyCategory {
  id: string;
  name: string;
  primary: boolean;
}

/** Reviews by number of stars, `"1"` to `"5"`. */
export type StarsDistribution = Record<string, number>;

export interface CompanyResponse {
  domain: string;
  data: {
    businessUnitId: string;
    identifyingName: string;
    displayName: string;
    websiteUrl: string | null;
    profileUrl: string;
    /** Whether the company has taken over its page. */
    claimed: boolean;
    categories: CompanyCategory[];
    rating: {
      trustScore: number | null;
      stars: number | null;
      numberOfReviews: number;
      starsDistribution: StarsDistribution | null;
      [key: string]: unknown;
    };
    contact: {
      email: string | null;
      phone: string | null;
      website: string | null;
      address: Record<string, unknown> | null;
      [key: string]: unknown;
    };
    countryCode: string | null;
    description: string | null;
    languages: string[];
    activity: {
      isAskingForReviews: boolean | null;
      claimedDate: string | null;
      /** How the company answers its negative reviews. */
      replyBehavior: {
        averageDaysToReply: number | null;
        lastReplyToNegativeReviewDate: string | null;
        replyPercentage: number | null;
        totalNegativeReviews: number | null;
        [key: string]: unknown;
      };
      [key: string]: unknown;
    };
    [key: string]: unknown;
  };
  [key: string]: unknown;
}

/** The company as stored at the last check, `lastSeenAt`. */
export interface CompanySnapshotResponse {
  businessUnitId: string;
  identifyingName: string;
  displayName: string;
  websiteUrl?: string | null;
  countryCode?: string | null;
  trustScore?: number | null;
  stars?: number | null;
  numberOfReviews?: number | null;
  starsDistribution?: StarsDistribution | null;
  /** Category ids. `categoryDetails` has their names. */
  categories?: string[];
  categoryDetails?: CompanyCategory[];
  primaryCategoryId?: string | null;
  contact?: Record<string, unknown> | null;
  activity?: Record<string, unknown> | null;
  firstSeenAt?: string;
  lastSeenAt?: string;
  [key: string]: unknown;
}

export interface CompanyHistoryParams {
  /** Only the last so many days, up to 3650. Without it, everything on record. */
  sinceDays?: number;
}

export interface CompanyHistoryResponse {
  domain: string;
  businessUnitId: string;
  identifyingName: string;
  displayName: string;
  current: {
    trustScore: number | null;
    stars: number | null;
    numberOfReviews: number;
    starsDistribution?: StarsDistribution | null;
    readAt: string;
    [key: string]: unknown;
  };
  /** Net change since the first point. Its score is null for a company that had none then. */
  change: { since: string; trustScore: number | null; numberOfReviews: number } | null;
  count: number;
  /** One for each day a figure changed. Newer days add the star split and how the company answers. */
  points: Array<{
    date: string;
    trustScore: number | null;
    stars: number | null;
    numberOfReviews: number;
    [key: string]: unknown;
  }>;
  [key: string]: unknown;
}

export interface CompetitorsParams extends Page {
  /** `false` looks in every country. Default: the country of the company. */
  sameCountry?: boolean;
  /** Rows per page, up to 20. */
  limit?: number;
}

/** A company in a list. */
export interface ListedCompany {
  businessUnitId: string;
  identifyingName: string;
  displayName: string;
  websiteUrl?: string | null;
  countryCode: string | null;
  primaryCategoryId: string | null;
  trustScore: number | null;
  stars: number | null;
  numberOfReviews: number;
  [key: string]: unknown;
}

export interface CompetitorsResponse {
  domain: string;
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  items: ListedCompany[];
  [key: string]: unknown;
}

export type Stars = 1 | 2 | 3 | 4 | 5;

export interface ReviewsParams extends Page {
  /** Star ratings to keep. */
  stars?: Stars | Stars[];
  /** Languages to keep, as in `en`. */
  languages?: string | string[];
  date?: 'all' | 'last30days' | 'last3months' | 'last6months' | 'last12months';
  /** Only reviews that Trustpilot marks as verified. */
  verified?: boolean;
  /** Only reviews that the company answered. */
  replies?: boolean;
  /** Words to find in the text. */
  search?: string;
  sort?: 'recency' | 'relevance';
}

export interface Review {
  id: string;
  rating: number;
  title: string;
  text: string;
  language?: string;
  likes?: number;
  source?: string;
  dates: {
    experiencedDate?: string | null;
    publishedDate: string;
    updatedDate?: string | null;
    [key: string]: unknown;
  };
  consumer: {
    id: string;
    displayName: string;
    countryCode?: string | null;
    numberOfReviews?: number;
    isVerified?: boolean;
    [key: string]: unknown;
  };
  /** The answer of the company. */
  reply?: { message?: string; publishedDate?: string; updatedDate?: string | null; [key: string]: unknown } | null;
  [key: string]: unknown;
}

export interface ReviewsResponse {
  domain: string;
  data: {
    pageProps: {
      businessUnit: {
        id: string;
        displayName: string;
        identifyingName: string;
        numberOfReviews: number;
        trustScore: number | null;
        stars: number | null;
        [key: string]: unknown;
      };
      reviews: Review[];
      filters: {
        totalNumberOfReviews: number;
        totalNumberOfFilteredReviews: number;
        pagination: { currentPage: number; perPage: number; totalCount: number; totalPages: number };
        [key: string]: unknown;
      };
      [key: string]: unknown;
    };
  };
  [key: string]: unknown;
}

export interface ReviewCountResponse {
  domain: string;
  data: { count: number };
  [key: string]: unknown;
}

export interface CompanySearchParams extends Page {
  /** Country of the search, as in `GB`. Default `US`. */
  country?: string;
  /** Default `trustscore desc`. */
  sortBy?: 'relevance' | 'trustscore desc' | 'trustscore asc' | 'reviewcount desc' | 'reviewcount asc';
}

export interface CompanySearchResponse {
  data: {
    totalHits: number;
    totalPages: number;
    businessUnits: Array<{
      businessUnitId: string;
      identifyingName: string;
      displayName: string;
      websiteUrl?: string | null;
      countryCode?: string | null;
      score: { trustScore: number | null; stars: number | null };
      numberOfReviews: number;
      categories: CompanyCategory[];
      [key: string]: unknown;
    }>;
  };
  [key: string]: unknown;
}

export interface SuggestionsResponse {
  data: { suggestions: Array<{ query: string; [key: string]: unknown }>; [key: string]: unknown };
  [key: string]: unknown;
}

export interface CategorySearchResponse {
  data: {
    categories: Array<{ categoryId: string; displayName: string; topLevelCategoryId?: string; [key: string]: unknown }>;
    [key: string]: unknown;
  };
  [key: string]: unknown;
}

export interface CategoriesResponse {
  categories: Array<{ id: string; name: string; subcategories: Array<{ id: string; name: string }> }>;
  [key: string]: unknown;
}

export interface CategoryCompaniesParams extends Page {
  /** Only companies of this country, as in `GB`. */
  country?: string;
  sort?: 'latest_review' | 'trustscore' | 'reviews_count';
}

export interface CategoryCompaniesResponse {
  categoryId: string;
  data: {
    pageUrl: string;
    businessUnits: {
      totalHits: number;
      totalPages: number;
      perPage: number;
      businesses: Array<{
        businessUnitId: string;
        identifyingName: string;
        displayName: string;
        trustScore: number | null;
        stars: number | null;
        numberOfReviews: number;
        location?: Record<string, unknown> | null;
        contact?: Record<string, unknown> | null;
        categories: Array<{ categoryId: string; displayName: string; isPrimary: boolean }>;
        [key: string]: unknown;
      }>;
      [key: string]: unknown;
    };
    [key: string]: unknown;
  };
  [key: string]: unknown;
}

export interface CategorySummaryResponse {
  count: number;
  results: Array<{
    /** Category id. */
    _id: string;
    companies: number;
    /** Companies without reviews count too, so it runs low: use it to rank, not to quote. */
    avgTrustScore: number | null;
    totalReviews: number;
  }>;
  [key: string]: unknown;
}

/** At least one of `category` and `country`. */
export type ScoreMoversParams = ({ category: string; country?: string } | { category?: string; country: string }) & {
  /** Length of the period, up to 365 days. Default 30. */
  windowDays?: number;
  direction?: 'any' | 'up' | 'down';
  /** Leaves out companies with fewer reviews: a single one moves a small company by a lot. Default 50. */
  minReviews?: number;
  /** Rows, up to 100. */
  limit?: number;
};

export interface ScoreMoversResponse {
  windowDays: number;
  direction: string;
  count: number;
  items: Array<{
    businessUnitId: string;
    identifyingName: string;
    displayName: string;
    countryCode: string | null;
    primaryCategoryId: string | null;
    scoreBefore: number;
    scoreNow: number;
    scoreChange: number;
    numberOfReviews: number;
    lastChangeOn: string;
    [key: string]: unknown;
  }>;
  [key: string]: unknown;
}

export interface CompaniesParams extends Page {
  /** Category id, the main one of the company or not. */
  category?: string;
  country?: string;
  /** Scores go from 1 to 5. */
  minTrustScore?: number;
  maxTrustScore?: number;
  minReviews?: number;
  maxReviews?: number;
  /** Answers at most this share of its negative reviews, in percent. */
  maxReplyPercentage?: number;
  sortBy?: 'numberOfReviews' | 'trustScore';
  order?: 'desc' | 'asc';
  /** Rows per page, up to 20. The pages end at 50. */
  limit?: number;
}

export interface CompaniesResponse {
  page: number;
  limit: number;
  /** Null while it is counted. */
  total: number | null;
  totalPages: number | null;
  items: Array<
    ListedCompany & {
      categories?: string[];
      /** When this row was read. */
      lastSeenAt?: string;
      activity: {
        replyPercentage?: number | null;
        averageDaysToReply?: number | null;
        isAskingForReviews?: boolean | null;
      };
    }
  >;
  [key: string]: unknown;
}

export interface DomainRecordResponse {
  domain: string;
  registrar?: string | null;
  /** Some registries do not publish dates. */
  registrationDate?: string | null;
  expirationDate?: string | null;
  domainAgeDays?: number | null;
  daysToExpiry?: number | null;
  nameServers?: string[];
  /** Certificate, mail servers and security headers. */
  website?: Record<string, unknown> | null;
  /** Simple warnings, as `newlyRegistered`. */
  riskSignals?: Record<string, boolean | null>;
  readAt: string;
  [key: string]: unknown;
}

export interface GooglePlayReviewsParams {
  /** Language of the reviews, as in `en`. */
  language?: string;
  /** Store of this country, as in `GB`. */
  country?: string;
  /** How many of the newest reviews, up to 100. */
  limit?: number;
}

export interface AppStoreReviewsParams {
  /** Store of this country, as in `GB`. */
  country?: string;
}

export interface AppReview {
  reviewId: string;
  rating: number;
  title?: string;
  text: string;
  author: string;
  version?: string | null;
  publishedDate: string;
  [key: string]: unknown;
}

export interface GooglePlayReviewsResponse {
  appId: string;
  app: Record<string, unknown>;
  rating: number | null;
  totalRatings: number | null;
  totalReviews?: number | null;
  reviews: Array<AppReview & { thumbsUp?: number; replyText?: string | null; replyDate?: string | null }>;
  readAt: string;
  [key: string]: unknown;
}

export interface AppStoreReviewsResponse {
  appId: string;
  app: Record<string, unknown>;
  rating: number | null;
  totalRatings: number | null;
  reviews: AppReview[];
  /** Store the reviews come from: a small one can have none of its own. */
  reviewCountry?: string | null;
  readAt: string;
  [key: string]: unknown;
}
