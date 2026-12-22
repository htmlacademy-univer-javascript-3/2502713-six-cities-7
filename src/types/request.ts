export enum RequestStatus {
  Idle = 'idle',
  Loading = 'loading',
  Ready = 'ready',
  Error = 'error',
  NotFound = 'not-found',
}

export type ListStatus = Exclude<RequestStatus, RequestStatus.NotFound>;
