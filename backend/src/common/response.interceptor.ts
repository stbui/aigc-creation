import { CallHandler, ExecutionContext, Injectable, NestInterceptor } from '@nestjs/common';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';

/** 统一成功响应信封: `{ code: 0, data, message: '' }` */
export interface ApiEnvelope<T> {
  code: 0;
  data: T | null;
  message: '';
}

@Injectable()
export class ResponseInterceptor<T> implements NestInterceptor<T, ApiEnvelope<T>> {
  intercept(_context: ExecutionContext, next: CallHandler<T>): Observable<ApiEnvelope<T>> {
    return next.handle().pipe(
      map((data) => ({
        code: 0 as const,
        data: data === undefined ? null : data,
        message: '' as const,
      })),
    );
  }
}
