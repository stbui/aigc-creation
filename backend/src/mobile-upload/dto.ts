/** 手机上传接口入参 DTO。 */
import { IsNotEmpty, IsString, MaxLength } from 'class-validator';

/** 手机端上传的请求体 (令牌) */
export class ReceiveUploadDto {
  @IsString()
  @IsNotEmpty({ message: '上传令牌不能为空' })
  @MaxLength(128)
  token: string;
}

/** 电脑端创建会话入参 */
export class CreateSessionDto {
  @IsString()
  @IsNotEmpty({ message: 'projectId 必传' })
  @MaxLength(64)
  projectId!: string;
}
