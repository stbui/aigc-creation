/**
 * 后台组合层内部依赖出口。
 *
 * 页面公开入口是 `./index`；本文件只给页面目录的 `components.ts` 组合层使用，
 * 允许它在确有必要时组合 shadcn 原子件。业务页面和业务子组件不得直接引用
 * `components/ui/*`。
 */

export {
  Alert,
  AlertDescription,
  AlertTitle,
} from '../ui/alert';
export { Badge } from '../ui/badge';
export {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '../ui/card';
export { Button } from '../ui/button';
export { CheckboxField } from './choice-fields';
export { DateField, DateRangeField } from './date-fields';
export {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '../ui/dropdown-menu';
export {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '../ui/dialog';
export { RadioGroup, RadioGroupItem } from '../ui/radio-group';
export {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '../ui/empty';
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
export { Separator } from '../ui/separator';
export { Skeleton as SkeletonBar } from '../ui/skeleton';
export { Spinner } from '../ui/spinner';
export { Tabs, TabsContent, TabsList, TabsTrigger } from '../ui/tabs';
export { Toggle } from '../ui/toggle';
export * from './index';
