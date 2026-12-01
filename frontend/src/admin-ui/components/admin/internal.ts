/**
 * 后台组合层内部依赖出口。
 *
 * 页面公开入口是 `./index`；本文件只给页面目录的 `components.ts` 组合层使用，
 * 允许它在确有必要时组合 shadcn 原子件。业务页面和业务子组件不得直接引用
 * `components/ui/*`。
 */

export * from './index';

export {
  Alert,
  AlertTitle,
  AlertDescription,
} from '../ui/alert';
export {
  Card,
  CardHeader,
  CardFooter,
  CardTitle,
  CardAction,
  CardDescription,
  CardContent,
} from '../ui/card';
export {
  Empty,
  EmptyHeader,
  EmptyTitle,
  EmptyDescription,
  EmptyContent,
  EmptyMedia,
} from '../ui/empty';
export { Tabs, TabsContent, TabsList, TabsTrigger } from '../ui/tabs';
export { Badge } from '../ui/badge';
export { Button } from '../ui/button';
export { Separator } from '../ui/separator';
export { Spinner } from '../ui/spinner';
export { Skeleton as SkeletonBar } from '../ui/skeleton';
export { Toggle } from '../ui/toggle';
export {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '../ui/alert-dialog';
export {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '../ui/dropdown-menu';
export {
  Field,
  FieldContent,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSeparator,
  FieldSet,
  FieldTitle,
} from '../ui/field';
export {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
  InputGroupText,
  InputGroupTextarea,
} from '../ui/input-group';
