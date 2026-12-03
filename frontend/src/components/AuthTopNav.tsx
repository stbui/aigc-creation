import { Link } from 'react-router-dom';
import { useUploadLimits } from '../context/UploadLimitsContext';

interface AuthTopNavProps {
  actionLabel: string;
  actionTo: string;
}

/** 独立认证页共用顶部导航，不依赖工作台外壳。 */
export function AuthTopNav({ actionLabel, actionTo }: AuthTopNavProps) {
  const { brand } = useUploadLimits();
  return (
    <header className="auth-topnav">
      <Link to="/workbench" className="auth-topnav-brand" aria-label={`返回${brand.name}工作台`}>
        <img
          src={brand.logoUrl ?? '/brand/huojue-mark.svg'}
          alt=""
          className="size-7 object-contain"
        />
        <span className="auth-topnav-brand-name">{brand.name}</span>
      </Link>
      <nav className="auth-topnav-links" aria-label="主导航">
        <Link to="/">首页</Link>
        <Link to="/packages">购买套餐</Link>
        <Link to="/works">我的作品</Link>
        <Link to="/tickets?type=consultation&compose=1">联系客服</Link>
      </nav>
      <Link to={actionTo} className="auth-topnav-action">
        {actionLabel}
      </Link>
    </header>
  );
}
