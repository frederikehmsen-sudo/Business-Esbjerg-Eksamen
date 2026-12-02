/* eslint-disable */
/* tslint:disable */
// @ts-nocheck
/*
 * ---------------------------------------------------------------
 * ## THIS FILE WAS GENERATED VIA SWAGGER-TYPESCRIPT-API        ##
 * ##                                                           ##
 * ## AUTHOR: acacode                                           ##
 * ## SOURCE: https://github.com/acacode/swagger-typescript-api ##
 * ---------------------------------------------------------------
 */

export enum Role {
  Employee = "Employee",
  Accountant = "Accountant",
  Admin = "Admin",
}

export enum RequestUnit {
  WholeDays = "WholeDays",
}

/** @format int32 */
export enum HolidayAccount {
  Value0 = 0,
  Value1 = 1,
}

export enum EmploymentType {
  PartTime = "PartTime",
  FullTime = "FullTime",
}

export enum DayOffType {
  PublicHoliday = "PublicHoliday",
  CompanyDayOff = "CompanyDayOff",
}

export interface AccountBalanceResponse {
  /** @format double */
  availableDays?: number;
  /** @format double */
  availableHours?: number;
}

export interface CalendarDayOffResponse {
  /** @format uuid */
  id?: string;
  /** @format date */
  date?: string;
  name?: string | null;
  type?: string | null;
}

export interface CalendarEntryResponse {
  /** @format uuid */
  requestId?: string;
  /** @format uuid */
  employeeId?: string;
  employeeName?: string | null;
  /** @format date */
  startDate?: string;
  /** @format date */
  endDate?: string;
  status?: string | null;
}

export interface CreateCalendarDayOffRequest {
  /** @format date */
  date: string;
  /**
   * @minLength 2
   * @maxLength 100
   */
  name: string;
  type: DayOffType;
}

export interface CreateEmployeeRequest {
  /**
   * @minLength 1
   * @maxLength 100
   */
  name: string;
  /**
   * @format email
   * @minLength 0
   * @maxLength 254
   */
  email: string;
  /** @format date */
  startDate?: string;
  employmentType?: EmploymentType;
  /**
   * @minLength 8
   * @maxLength 128
   */
  initialPassword: string;
  workSchedule: WeeklyHoursRequest;
}

export interface CreateHolidayRequestRequest {
  /** @format date */
  startDate?: string | null;
  /** @format date */
  endDate?: string | null;
  account?: HolidayAccount;
  comment?: string | null;
}

export interface CreateHolidayRuleSetRequest {
  /**
   * @minLength 3
   * @maxLength 100
   */
  name: string;
  /** @format date */
  effectiveFrom: string;
  /**
   * @format double
   * @min 0.01
   * @max 10
   */
  weeks1To5DaysEarnedPerMonth?: number;
  /**
   * @format int32
   * @min 1
   * @max 12
   */
  weeks1To5EarningStartMonth?: number;
  /**
   * @format int32
   * @min 1
   * @max 36
   */
  weeks1To5EarningLengthMonths?: number;
  /**
   * @format int32
   * @min 0
   * @max 36
   */
  weeks1To5UsageStartsMonthsAfterEarningStart?: number;
  /**
   * @format int32
   * @min 1
   * @max 36
   */
  weeks1To5UsageLengthMonths?: number;
  week6Enabled?: boolean;
  /**
   * @format double
   * @min 0
   * @max 40
   */
  week6HoursEarnedPerMonth?: number;
  /**
   * @format int32
   * @min 1
   * @max 12
   */
  week6EarningStartMonth?: number;
  /**
   * @format int32
   * @min 1
   * @max 36
   */
  week6EarningLengthMonths?: number;
  /**
   * @format int32
   * @min 0
   * @max 36
   */
  week6UsageStartsMonthsAfterEarningStart?: number;
  /**
   * @format int32
   * @min 1
   * @max 36
   */
  week6UsageLengthMonths?: number;
  /**
   * @format int32
   * @min 1
   * @max 30
   */
  mainHolidayDays?: number;
  /**
   * @format int32
   * @min 1
   * @max 12
   */
  mainHolidayWindowStartMonth?: number;
  /**
   * @format int32
   * @min 1
   * @max 12
   */
  mainHolidayWindowEndMonth?: number;
  /**
   * @format int32
   * @min 0
   * @max 12
   */
  noticeMainHolidayMonths?: number;
  /**
   * @format int32
   * @min 0
   * @max 12
   */
  noticeOtherHolidayMonths?: number;
  /**
   * @format int32
   * @min 0
   * @max 30
   */
  maxTransferDays?: number;
  /**
   * @format int32
   * @min 1
   * @max 12
   */
  weeks1To5TransferDeadlineMonth?: number;
  /**
   * @format int32
   * @min 1
   * @max 12
   */
  week6TransferDeadlineMonth?: number;
  /**
   * @format int32
   * @min 0
   * @max 30
   */
  maxHolidayDebtDays?: number;
  /**
   * @format int32
   * @min 1
   * @max 12
   */
  debtClearedByMonth?: number;
  requestUnit?: RequestUnit;
}

export interface CreateHolidayTransferRequest {
  account?: HolidayAccount;
  /** @format date */
  fromEarningFrom?: string | null;
  /** @format double */
  days?: number | null;
  comment?: string | null;
}

export interface CreateUserRequest {
  /**
   * @minLength 3
   * @maxLength 50
   * @pattern ^[a-zA-Z0-9._-]+$
   */
  username: string;
  /**
   * @minLength 8
   * @maxLength 128
   */
  password: string;
  role: Role;
}

export interface CreateWorkScheduleRequest {
  /** @format time */
  mondayFrom?: string | null;
  /** @format time */
  mondayTo?: string | null;
  /** @format time */
  tuesdayFrom?: string | null;
  /** @format time */
  tuesdayTo?: string | null;
  /** @format time */
  wednesdayFrom?: string | null;
  /** @format time */
  wednesdayTo?: string | null;
  /** @format time */
  thursdayFrom?: string | null;
  /** @format time */
  thursdayTo?: string | null;
  /** @format time */
  fridayFrom?: string | null;
  /** @format time */
  fridayTo?: string | null;
  /** @format date */
  validFrom?: string;
}

export interface EmployeeResponse {
  /** @format uuid */
  id?: string;
  name?: string | null;
  email?: string | null;
  /** @format date */
  startDate?: string;
  /** @format date */
  endDate?: string | null;
  employmentType?: string | null;
  isActive?: boolean;
}

export interface HolidayBalanceResponse {
  /** @format uuid */
  employeeId?: string;
  employeeName?: string | null;
  /** @format date */
  asOf?: string;
  /** @format double */
  dayLengthHours?: number;
  weeks1To5?: AccountBalanceResponse;
  week6?: AccountBalanceResponse;
  periods?: HolidayPeriodResponse[] | null;
}

export interface HolidayDayCostResponse {
  /** @format date */
  date?: string;
  /** @format double */
  hours?: number;
}

export interface HolidayDecisionRequest {
  note?: string | null;
}

export interface HolidayPeriodResponse {
  account?: string | null;
  /** @format date */
  earningFrom?: string;
  /** @format date */
  earningTo?: string;
  /** @format date */
  usableFrom?: string;
  /** @format date */
  usableTo?: string;
  /** @format double */
  earnedDays?: number;
  /** @format double */
  usedDays?: number;
  /** @format double */
  remainingDays?: number;
  /** @format double */
  remainingHours?: number;
  expired?: boolean;
  /** @format double */
  transferredOutDays?: number;
  isTransfer?: boolean;
  /** @format double */
  earnedHours?: number;
  /** @format double */
  usedHours?: number;
}

export interface HolidayRequestEventResponse {
  status?: string | null;
  /** @format uuid */
  changedByUserId?: string;
  /** @format date-time */
  changedAt?: string;
  note?: string | null;
}

export interface HolidayRequestPreviewResponse {
  /** @format date */
  startDate?: string;
  /** @format date */
  endDate?: string;
  account?: string | null;
  days?: HolidayDayCostResponse[] | null;
  /** @format double */
  totalHours?: number;
}

export interface HolidayRequestResponse {
  /** @format uuid */
  id?: string;
  /** @format uuid */
  employeeId?: string;
  employeeName?: string | null;
  account?: string | null;
  /** @format date */
  startDate?: string;
  /** @format date */
  endDate?: string;
  /** @format int32 */
  workingDays?: number;
  /** @format double */
  hours?: number;
  status?: string | null;
  comment?: string | null;
  /** @format date-time */
  createdAt?: string;
}

export interface HolidayRuleSetResponse {
  /** @format uuid */
  id?: string;
  name?: string | null;
  /** @format date */
  effectiveFrom?: string;
  /** @format date-time */
  createdAt?: string;
  /** @format uuid */
  createdBy?: string;
  /** @format double */
  weeks1To5DaysEarnedPerMonth?: number;
  /** @format int32 */
  weeks1To5EarningStartMonth?: number;
  /** @format int32 */
  weeks1To5EarningLengthMonths?: number;
  /** @format int32 */
  weeks1To5UsageStartsMonthsAfterEarningStart?: number;
  /** @format int32 */
  weeks1To5UsageLengthMonths?: number;
  week6Enabled?: boolean;
  /** @format double */
  week6HoursEarnedPerMonth?: number;
  /** @format int32 */
  week6EarningStartMonth?: number;
  /** @format int32 */
  week6EarningLengthMonths?: number;
  /** @format int32 */
  week6UsageStartsMonthsAfterEarningStart?: number;
  /** @format int32 */
  week6UsageLengthMonths?: number;
  /** @format int32 */
  mainHolidayDays?: number;
  /** @format int32 */
  mainHolidayWindowStartMonth?: number;
  /** @format int32 */
  mainHolidayWindowEndMonth?: number;
  /** @format int32 */
  noticeMainHolidayMonths?: number;
  /** @format int32 */
  noticeOtherHolidayMonths?: number;
  /** @format int32 */
  maxTransferDays?: number;
  /** @format int32 */
  weeks1To5TransferDeadlineMonth?: number;
  /** @format int32 */
  week6TransferDeadlineMonth?: number;
  /** @format int32 */
  maxHolidayDebtDays?: number;
  /** @format int32 */
  debtClearedByMonth?: number;
  requestUnit?: string | null;
}

export interface HolidayTransferResponse {
  /** @format uuid */
  id?: string;
  /** @format uuid */
  employeeId?: string;
  employeeName?: string | null;
  account?: string | null;
  /** @format date */
  fromEarningFrom?: string;
  /** @format double */
  days?: number;
  status?: string | null;
  comment?: string | null;
  /** @format date-time */
  createdAt?: string;
}

export interface LoginRequest {
  /**
   * @minLength 1
   * @maxLength 50
   */
  username: string;
  /**
   * @minLength 1
   * @maxLength 128
   */
  password: string;
}

export interface LoginResponse {
  token?: string | null;
  role?: string | null;
}

export interface ProblemDetails {
  type?: string | null;
  title?: string | null;
  /** @format int32 */
  status?: number | null;
  detail?: string | null;
  instance?: string | null;
  [key: string]: any;
}

export interface ResetPasswordRequest {
  /**
   * @minLength 8
   * @maxLength 128
   */
  newPassword: string;
}

export interface UpdateEmployeeRequest {
  /**
   * @minLength 1
   * @maxLength 100
   */
  name: string;
  /**
   * @format email
   * @minLength 0
   * @maxLength 254
   */
  email: string;
  employmentType?: EmploymentType;
}

export interface UpdateUserRequest {
  /**
   * @minLength 3
   * @maxLength 50
   * @pattern ^[a-zA-Z0-9._-]+$
   */
  username: string;
  /**
   * @minLength 8
   * @maxLength 128
   */
  password?: string | null;
  role?: Role;
}

export interface UserResponse {
  /** @format uuid */
  id?: string;
  username?: string | null;
  role?: string | null;
}

export interface WeeklyHoursRequest {
  /** @format time */
  mondayFrom?: string | null;
  /** @format time */
  mondayTo?: string | null;
  /** @format time */
  tuesdayFrom?: string | null;
  /** @format time */
  tuesdayTo?: string | null;
  /** @format time */
  wednesdayFrom?: string | null;
  /** @format time */
  wednesdayTo?: string | null;
  /** @format time */
  thursdayFrom?: string | null;
  /** @format time */
  thursdayTo?: string | null;
  /** @format time */
  fridayFrom?: string | null;
  /** @format time */
  fridayTo?: string | null;
}

export interface WorkScheduleDayResponse {
  day?: string | null;
  /** @format time */
  from?: string | null;
  /** @format time */
  to?: string | null;
  /** @format double */
  hours?: number;
}

export interface WorkScheduleResponse {
  /** @format uuid */
  id?: string;
  /** @format date */
  validFrom?: string;
  /** @format date */
  validTo?: string | null;
  days?: WorkScheduleDayResponse[] | null;
  /** @format double */
  weeklyHours?: number;
}

export type QueryParamsType = Record<string | number, any>;
export type ResponseFormat = keyof Omit<Body, "body" | "bodyUsed">;

export interface FullRequestParams extends Omit<RequestInit, "body"> {
  /** set parameter to `true` for call `securityWorker` for this request */
  secure?: boolean;
  /** request path */
  path: string;
  /** content type of request body */
  type?: ContentType;
  /** query params */
  query?: QueryParamsType;
  /** format of response (i.e. response.json() -> format: "json") */
  format?: ResponseFormat;
  /** request body */
  body?: unknown;
  /** base url */
  baseUrl?: string;
  /** request cancellation token */
  cancelToken?: CancelToken;
}

export type RequestParams = Omit<
  FullRequestParams,
  "body" | "method" | "query" | "path"
>;

export interface ApiConfig<SecurityDataType = unknown> {
  baseUrl?: string;
  baseApiParams?: Omit<RequestParams, "baseUrl" | "cancelToken" | "signal">;
  securityWorker?: (
    securityData: SecurityDataType | null,
  ) => Promise<RequestParams | void> | RequestParams | void;
  customFetch?: typeof fetch;
}

export interface HttpResponse<D extends unknown, E extends unknown = unknown>
  extends Response {
  data: D;
  error: E;
}

type CancelToken = Symbol | string | number;

export enum ContentType {
  Json = "application/json",
  JsonApi = "application/vnd.api+json",
  FormData = "multipart/form-data",
  UrlEncoded = "application/x-www-form-urlencoded",
  Text = "text/plain",
}

export class HttpClient<SecurityDataType = unknown> {
  public baseUrl: string = "";
  private securityData: SecurityDataType | null = null;
  private securityWorker?: ApiConfig<SecurityDataType>["securityWorker"];
  private abortControllers = new Map<CancelToken, AbortController>();
  private customFetch = (...fetchParams: Parameters<typeof fetch>) =>
    fetch(...fetchParams);

  private baseApiParams: RequestParams = {
    credentials: "same-origin",
    headers: {},
    redirect: "follow",
    referrerPolicy: "no-referrer",
  };

  constructor(apiConfig: ApiConfig<SecurityDataType> = {}) {
    Object.assign(this, apiConfig);
  }

  public setSecurityData = (data: SecurityDataType | null) => {
    this.securityData = data;
  };

  protected encodeQueryParam(key: string, value: any) {
    const encodedKey = encodeURIComponent(key);
    return `${encodedKey}=${encodeURIComponent(typeof value === "number" ? value : `${value}`)}`;
  }

  protected addQueryParam(query: QueryParamsType, key: string) {
    return this.encodeQueryParam(key, query[key]);
  }

  protected addArrayQueryParam(query: QueryParamsType, key: string) {
    const value = query[key];
    return value.map((v: any) => this.encodeQueryParam(key, v)).join("&");
  }

  protected toQueryString(rawQuery?: QueryParamsType): string {
    const query = rawQuery || {};
    const keys = Object.keys(query).filter(
      (key) => "undefined" !== typeof query[key],
    );
    return keys
      .map((key) =>
        Array.isArray(query[key])
          ? this.addArrayQueryParam(query, key)
          : this.addQueryParam(query, key),
      )
      .join("&");
  }

  protected addQueryParams(rawQuery?: QueryParamsType): string {
    const queryString = this.toQueryString(rawQuery);
    return queryString ? `?${queryString}` : "";
  }

  private contentFormatters: Record<ContentType, (input: any) => any> = {
    [ContentType.Json]: (input: any) =>
      input !== null && (typeof input === "object" || typeof input === "string")
        ? JSON.stringify(input)
        : input,
    [ContentType.JsonApi]: (input: any) =>
      input !== null && (typeof input === "object" || typeof input === "string")
        ? JSON.stringify(input)
        : input,
    [ContentType.Text]: (input: any) =>
      input !== null && typeof input !== "string"
        ? JSON.stringify(input)
        : input,
    [ContentType.FormData]: (input: any) => {
      if (input instanceof FormData) {
        return input;
      }

      return Object.keys(input || {}).reduce((formData, key) => {
        const property = input[key];
        formData.append(
          key,
          property instanceof Blob
            ? property
            : typeof property === "object" && property !== null
              ? JSON.stringify(property)
              : `${property}`,
        );
        return formData;
      }, new FormData());
    },
    [ContentType.UrlEncoded]: (input: any) => this.toQueryString(input),
  };

  protected mergeRequestParams(
    params1: RequestParams,
    params2?: RequestParams,
  ): RequestParams {
    return {
      ...this.baseApiParams,
      ...params1,
      ...(params2 || {}),
      headers: {
        ...(this.baseApiParams.headers || {}),
        ...(params1.headers || {}),
        ...((params2 && params2.headers) || {}),
      },
    };
  }

  protected createAbortSignal = (
    cancelToken: CancelToken,
  ): AbortSignal | undefined => {
    if (this.abortControllers.has(cancelToken)) {
      const abortController = this.abortControllers.get(cancelToken);
      if (abortController) {
        return abortController.signal;
      }
      return void 0;
    }

    const abortController = new AbortController();
    this.abortControllers.set(cancelToken, abortController);
    return abortController.signal;
  };

  public abortRequest = (cancelToken: CancelToken) => {
    const abortController = this.abortControllers.get(cancelToken);

    if (abortController) {
      abortController.abort();
      this.abortControllers.delete(cancelToken);
    }
  };

  public request = async <T = any, E = any>({
    body,
    secure,
    path,
    type,
    query,
    format,
    baseUrl,
    cancelToken,
    ...params
  }: FullRequestParams): Promise<HttpResponse<T, E>> => {
    const secureParams =
      ((typeof secure === "boolean" ? secure : this.baseApiParams.secure) &&
        this.securityWorker &&
        (await this.securityWorker(this.securityData))) ||
      {};
    const requestParams = this.mergeRequestParams(params, secureParams);
    const queryString = query && this.toQueryString(query);
    const payloadFormatter = this.contentFormatters[type || ContentType.Json];
    const responseFormat = format || requestParams.format;

    return this.customFetch(
      `${baseUrl || this.baseUrl || ""}${path}${queryString ? `?${queryString}` : ""}`,
      {
        ...requestParams,
        headers: {
          ...(requestParams.headers || {}),
          ...(type && type !== ContentType.FormData
            ? { "Content-Type": type }
            : {}),
        },
        signal:
          (cancelToken
            ? this.createAbortSignal(cancelToken)
            : requestParams.signal) || null,
        body:
          typeof body === "undefined" || body === null
            ? null
            : payloadFormatter(body),
      },
    ).then(async (response) => {
      const r = response as HttpResponse<T, E>;
      r.data = null as unknown as T;
      r.error = null as unknown as E;

      const responseToParse = responseFormat ? response.clone() : response;
      const data = !responseFormat
        ? r
        : await responseToParse[responseFormat]()
            .then((data) => {
              if (r.ok) {
                r.data = data;
              } else {
                r.error = data;
              }
              return r;
            })
            .catch((e) => {
              r.error = e;
              return r;
            });

      if (cancelToken) {
        this.abortControllers.delete(cancelToken);
      }

      if (!response.ok) throw data;
      return data;
    });
  };
}

/**
 * @title API
 * @version 1.0
 */
export class Api<
  SecurityDataType extends unknown,
> extends HttpClient<SecurityDataType> {
  api = {
    /**
     * No description
     *
     * @tags CalendarDayOff
     * @name CalendarDayOffList
     * @request GET:/api/CalendarDayOff
     * @secure
     */
    calendarDayOffList: (
      query?: {
        /** @format date */
        from?: string;
        /** @format date */
        to?: string;
      },
      params: RequestParams = {},
    ) =>
      this.request<CalendarDayOffResponse[], string>({
        path: `/api/CalendarDayOff`,
        method: "GET",
        query: query,
        secure: true,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags CalendarDayOff
     * @name CalendarDayOffCreate
     * @request POST:/api/CalendarDayOff
     * @secure
     */
    calendarDayOffCreate: (
      data: CreateCalendarDayOffRequest,
      params: RequestParams = {},
    ) =>
      this.request<CalendarDayOffResponse, string>({
        path: `/api/CalendarDayOff`,
        method: "POST",
        body: data,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags CalendarDayOff
     * @name CalendarDayOffGenerateCreate
     * @request POST:/api/CalendarDayOff/generate/{year}
     * @secure
     */
    calendarDayOffGenerateCreate: (year: number, params: RequestParams = {}) =>
      this.request<CalendarDayOffResponse[], string>({
        path: `/api/CalendarDayOff/generate/${year}`,
        method: "POST",
        secure: true,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags CalendarDayOff
     * @name CalendarDayOffDelete
     * @request DELETE:/api/CalendarDayOff/{id}
     * @secure
     */
    calendarDayOffDelete: (id: string, params: RequestParams = {}) =>
      this.request<void, string>({
        path: `/api/CalendarDayOff/${id}`,
        method: "DELETE",
        secure: true,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Employee
     * @name EmployeeList
     * @request GET:/api/Employee
     * @secure
     */
    employeeList: (
      query?: {
        /** @default false */
        includeFormer?: boolean;
      },
      params: RequestParams = {},
    ) =>
      this.request<EmployeeResponse[], any>({
        path: `/api/Employee`,
        method: "GET",
        query: query,
        secure: true,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Employee
     * @name EmployeeCreate
     * @request POST:/api/Employee
     * @secure
     */
    employeeCreate: (data: CreateEmployeeRequest, params: RequestParams = {}) =>
      this.request<EmployeeResponse, string>({
        path: `/api/Employee`,
        method: "POST",
        body: data,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Employee
     * @name EmployeeDetail
     * @request GET:/api/Employee/{id}
     * @secure
     */
    employeeDetail: (id: string, params: RequestParams = {}) =>
      this.request<EmployeeResponse, string>({
        path: `/api/Employee/${id}`,
        method: "GET",
        secure: true,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Employee
     * @name EmployeeUpdate
     * @request PUT:/api/Employee/{id}
     * @secure
     */
    employeeUpdate: (
      id: string,
      data: UpdateEmployeeRequest,
      params: RequestParams = {},
    ) =>
      this.request<EmployeeResponse, string>({
        path: `/api/Employee/${id}`,
        method: "PUT",
        body: data,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Employee
     * @name EmployeeDelete
     * @request DELETE:/api/Employee/{id}
     * @secure
     */
    employeeDelete: (
      id: string,
      query?: {
        /** @format date */
        endDate?: string;
      },
      params: RequestParams = {},
    ) =>
      this.request<void, string>({
        path: `/api/Employee/${id}`,
        method: "DELETE",
        query: query,
        secure: true,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Employee
     * @name EmployeeResetPasswordCreate
     * @request POST:/api/Employee/{id}/reset-password
     * @secure
     */
    employeeResetPasswordCreate: (
      id: string,
      data: ResetPasswordRequest,
      params: RequestParams = {},
    ) =>
      this.request<void, string>({
        path: `/api/Employee/${id}/reset-password`,
        method: "POST",
        body: data,
        secure: true,
        type: ContentType.Json,
        ...params,
      }),

    /**
     * No description
     *
     * @tags HolidayRequest
     * @name HolidayRequestPreviewCreate
     * @request POST:/api/HolidayRequest/preview
     * @secure
     */
    holidayRequestPreviewCreate: (
      data: CreateHolidayRequestRequest,
      params: RequestParams = {},
    ) =>
      this.request<HolidayRequestPreviewResponse, any>({
        path: `/api/HolidayRequest/preview`,
        method: "POST",
        body: data,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags HolidayRequest
     * @name HolidayRequestCreate
     * @request POST:/api/HolidayRequest
     * @secure
     */
    holidayRequestCreate: (
      data: CreateHolidayRequestRequest,
      params: RequestParams = {},
    ) =>
      this.request<HolidayRequestResponse, any>({
        path: `/api/HolidayRequest`,
        method: "POST",
        body: data,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags HolidayRequest
     * @name HolidayRequestMeList
     * @request GET:/api/HolidayRequest/me
     * @secure
     */
    holidayRequestMeList: (params: RequestParams = {}) =>
      this.request<HolidayRequestResponse[], any>({
        path: `/api/HolidayRequest/me`,
        method: "GET",
        secure: true,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags HolidayRequest
     * @name HolidayRequestCancelCreate
     * @request POST:/api/HolidayRequest/{id}/cancel
     * @secure
     */
    holidayRequestCancelCreate: (
      id: string,
      data: HolidayDecisionRequest,
      params: RequestParams = {},
    ) =>
      this.request<HolidayRequestResponse, any>({
        path: `/api/HolidayRequest/${id}/cancel`,
        method: "POST",
        body: data,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags HolidayRequest
     * @name HolidayRequestBalanceMeList
     * @request GET:/api/HolidayRequest/balance/me
     * @secure
     */
    holidayRequestBalanceMeList: (
      query?: {
        /** @format date */
        date?: string;
      },
      params: RequestParams = {},
    ) =>
      this.request<HolidayBalanceResponse, any>({
        path: `/api/HolidayRequest/balance/me`,
        method: "GET",
        query: query,
        secure: true,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags HolidayRequest
     * @name HolidayRequestPendingList
     * @request GET:/api/HolidayRequest/pending
     * @secure
     */
    holidayRequestPendingList: (params: RequestParams = {}) =>
      this.request<HolidayRequestResponse[], any>({
        path: `/api/HolidayRequest/pending`,
        method: "GET",
        secure: true,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags HolidayRequest
     * @name HolidayRequestApproveCreate
     * @request POST:/api/HolidayRequest/{id}/approve
     * @secure
     */
    holidayRequestApproveCreate: (
      id: string,
      data: HolidayDecisionRequest,
      params: RequestParams = {},
    ) =>
      this.request<HolidayRequestResponse, any>({
        path: `/api/HolidayRequest/${id}/approve`,
        method: "POST",
        body: data,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags HolidayRequest
     * @name HolidayRequestDeclineCreate
     * @request POST:/api/HolidayRequest/{id}/decline
     * @secure
     */
    holidayRequestDeclineCreate: (
      id: string,
      data: HolidayDecisionRequest,
      params: RequestParams = {},
    ) =>
      this.request<HolidayRequestResponse, any>({
        path: `/api/HolidayRequest/${id}/decline`,
        method: "POST",
        body: data,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags HolidayRequest
     * @name HolidayRequestEmployeeDetail
     * @request GET:/api/HolidayRequest/employee/{employeeId}
     * @secure
     */
    holidayRequestEmployeeDetail: (
      employeeId: string,
      params: RequestParams = {},
    ) =>
      this.request<HolidayRequestResponse[], any>({
        path: `/api/HolidayRequest/employee/${employeeId}`,
        method: "GET",
        secure: true,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags HolidayRequest
     * @name HolidayRequestBalanceEmployeeDetail
     * @request GET:/api/HolidayRequest/balance/employee/{employeeId}
     * @secure
     */
    holidayRequestBalanceEmployeeDetail: (
      employeeId: string,
      query?: {
        /** @format date */
        date?: string;
      },
      params: RequestParams = {},
    ) =>
      this.request<HolidayBalanceResponse, any>({
        path: `/api/HolidayRequest/balance/employee/${employeeId}`,
        method: "GET",
        query: query,
        secure: true,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags HolidayRequest
     * @name HolidayRequestHistoryList
     * @request GET:/api/HolidayRequest/{id}/history
     * @secure
     */
    holidayRequestHistoryList: (id: string, params: RequestParams = {}) =>
      this.request<HolidayRequestEventResponse[], any>({
        path: `/api/HolidayRequest/${id}/history`,
        method: "GET",
        secure: true,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags HolidayRequest
     * @name HolidayRequestCalendarList
     * @request GET:/api/HolidayRequest/calendar
     * @secure
     */
    holidayRequestCalendarList: (
      query?: {
        /** @format date */
        from?: string;
        /** @format date */
        to?: string;
      },
      params: RequestParams = {},
    ) =>
      this.request<CalendarEntryResponse[], any>({
        path: `/api/HolidayRequest/calendar`,
        method: "GET",
        query: query,
        secure: true,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags HolidayRuleSet
     * @name HolidayRuleSetList
     * @request GET:/api/HolidayRuleSet
     * @secure
     */
    holidayRuleSetList: (params: RequestParams = {}) =>
      this.request<HolidayRuleSetResponse[], any>({
        path: `/api/HolidayRuleSet`,
        method: "GET",
        secure: true,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags HolidayRuleSet
     * @name HolidayRuleSetCreate
     * @request POST:/api/HolidayRuleSet
     * @secure
     */
    holidayRuleSetCreate: (
      data: CreateHolidayRuleSetRequest,
      params: RequestParams = {},
    ) =>
      this.request<HolidayRuleSetResponse, string>({
        path: `/api/HolidayRuleSet`,
        method: "POST",
        body: data,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags HolidayRuleSet
     * @name HolidayRuleSetInForceList
     * @request GET:/api/HolidayRuleSet/in-force
     * @secure
     */
    holidayRuleSetInForceList: (
      query?: {
        /** @format date */
        date?: string;
      },
      params: RequestParams = {},
    ) =>
      this.request<HolidayRuleSetResponse, string>({
        path: `/api/HolidayRuleSet/in-force`,
        method: "GET",
        query: query,
        secure: true,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags HolidayRuleSet
     * @name HolidayRuleSetPresetsList
     * @request GET:/api/HolidayRuleSet/presets
     * @secure
     */
    holidayRuleSetPresetsList: (params: RequestParams = {}) =>
      this.request<CreateHolidayRuleSetRequest[], any>({
        path: `/api/HolidayRuleSet/presets`,
        method: "GET",
        secure: true,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags HolidayTransfer
     * @name HolidayTransferCreate
     * @request POST:/api/HolidayTransfer
     * @secure
     */
    holidayTransferCreate: (
      data: CreateHolidayTransferRequest,
      params: RequestParams = {},
    ) =>
      this.request<HolidayTransferResponse, any>({
        path: `/api/HolidayTransfer`,
        method: "POST",
        body: data,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags HolidayTransfer
     * @name HolidayTransferMeList
     * @request GET:/api/HolidayTransfer/me
     * @secure
     */
    holidayTransferMeList: (params: RequestParams = {}) =>
      this.request<HolidayTransferResponse[], any>({
        path: `/api/HolidayTransfer/me`,
        method: "GET",
        secure: true,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags HolidayTransfer
     * @name HolidayTransferCancelCreate
     * @request POST:/api/HolidayTransfer/{id}/cancel
     * @secure
     */
    holidayTransferCancelCreate: (
      id: string,
      data: HolidayDecisionRequest,
      params: RequestParams = {},
    ) =>
      this.request<HolidayTransferResponse, any>({
        path: `/api/HolidayTransfer/${id}/cancel`,
        method: "POST",
        body: data,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags HolidayTransfer
     * @name HolidayTransferPendingList
     * @request GET:/api/HolidayTransfer/pending
     * @secure
     */
    holidayTransferPendingList: (params: RequestParams = {}) =>
      this.request<HolidayTransferResponse[], any>({
        path: `/api/HolidayTransfer/pending`,
        method: "GET",
        secure: true,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags HolidayTransfer
     * @name HolidayTransferApproveCreate
     * @request POST:/api/HolidayTransfer/{id}/approve
     * @secure
     */
    holidayTransferApproveCreate: (
      id: string,
      data: HolidayDecisionRequest,
      params: RequestParams = {},
    ) =>
      this.request<HolidayTransferResponse, any>({
        path: `/api/HolidayTransfer/${id}/approve`,
        method: "POST",
        body: data,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags HolidayTransfer
     * @name HolidayTransferDeclineCreate
     * @request POST:/api/HolidayTransfer/{id}/decline
     * @secure
     */
    holidayTransferDeclineCreate: (
      id: string,
      data: HolidayDecisionRequest,
      params: RequestParams = {},
    ) =>
      this.request<HolidayTransferResponse, any>({
        path: `/api/HolidayTransfer/${id}/decline`,
        method: "POST",
        body: data,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags HolidayTransfer
     * @name HolidayTransferEmployeeDetail
     * @request GET:/api/HolidayTransfer/employee/{employeeId}
     * @secure
     */
    holidayTransferEmployeeDetail: (
      employeeId: string,
      params: RequestParams = {},
    ) =>
      this.request<HolidayTransferResponse[], any>({
        path: `/api/HolidayTransfer/employee/${employeeId}`,
        method: "GET",
        secure: true,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags HolidayTransfer
     * @name HolidayTransferHistoryList
     * @request GET:/api/HolidayTransfer/{id}/history
     * @secure
     */
    holidayTransferHistoryList: (id: string, params: RequestParams = {}) =>
      this.request<HolidayRequestEventResponse[], any>({
        path: `/api/HolidayTransfer/${id}/history`,
        method: "GET",
        secure: true,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags User
     * @name UserList
     * @request GET:/api/User
     * @secure
     */
    userList: (params: RequestParams = {}) =>
      this.request<UserResponse[], any>({
        path: `/api/User`,
        method: "GET",
        secure: true,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags User
     * @name UserCreate
     * @request POST:/api/User
     * @secure
     */
    userCreate: (data: CreateUserRequest, params: RequestParams = {}) =>
      this.request<UserResponse, any>({
        path: `/api/User`,
        method: "POST",
        body: data,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags User
     * @name UserDelete
     * @request DELETE:/api/User/{id}
     * @secure
     */
    userDelete: (id: string, params: RequestParams = {}) =>
      this.request<void, any>({
        path: `/api/User/${id}`,
        method: "DELETE",
        secure: true,
        ...params,
      }),

    /**
     * No description
     *
     * @tags User
     * @name UserUpdate
     * @request PUT:/api/User/{id}
     * @secure
     */
    userUpdate: (
      id: string,
      data: UpdateUserRequest,
      params: RequestParams = {},
    ) =>
      this.request<UserResponse, any>({
        path: `/api/User/${id}`,
        method: "PUT",
        body: data,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags WorkSchedule
     * @name WorkScheduleEmployeeDetail
     * @request GET:/api/WorkSchedule/employee/{employeeId}
     * @secure
     */
    workScheduleEmployeeDetail: (
      employeeId: string,
      params: RequestParams = {},
    ) =>
      this.request<WorkScheduleResponse[], any>({
        path: `/api/WorkSchedule/employee/${employeeId}`,
        method: "GET",
        secure: true,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags WorkSchedule
     * @name WorkScheduleEmployeeCreate
     * @request POST:/api/WorkSchedule/employee/{employeeId}
     * @secure
     */
    workScheduleEmployeeCreate: (
      employeeId: string,
      data: CreateWorkScheduleRequest,
      params: RequestParams = {},
    ) =>
      this.request<WorkScheduleResponse, any>({
        path: `/api/WorkSchedule/employee/${employeeId}`,
        method: "POST",
        body: data,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags WorkSchedule
     * @name WorkScheduleMeList
     * @request GET:/api/WorkSchedule/me
     * @secure
     */
    workScheduleMeList: (params: RequestParams = {}) =>
      this.request<WorkScheduleResponse[], any>({
        path: `/api/WorkSchedule/me`,
        method: "GET",
        secure: true,
        format: "json",
        ...params,
      }),
  };
  login = {
    /**
     * No description
     *
     * @tags Login
     * @name LoginCreate
     * @request POST:/login
     * @secure
     */
    loginCreate: (data: LoginRequest, params: RequestParams = {}) =>
      this.request<LoginResponse, ProblemDetails>({
        path: `/login`,
        method: "POST",
        body: data,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),
  };
}
