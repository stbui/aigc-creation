import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';

import { PersonalPage } from '../../components/PersonalPage';
import { HELP_ARTICLES, HELP_CATEGORIES, HELP_CENTER_META, type HelpCategoryId } from './constants';
import { HelpCategoryCard, HelpContactCard, HelpFaqItem, HelpSearch } from './components';
import { useDocumentMeta } from './hooks';

export function HelpCenterPage() {
  useDocumentMeta(HELP_CENTER_META.title, HELP_CENTER_META.description);
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<HelpCategoryId | 'all'>('all');

  const normalizedQuery = query.trim().toLowerCase();
  const visibleArticles = useMemo(
    () =>
      HELP_ARTICLES.filter((article) => {
        const matchesCategory = category === 'all' || article.category === category;
        const matchesQuery =
          !normalizedQuery || `${article.question} ${article.answer}`.toLowerCase().includes(normalizedQuery);
        return matchesCategory && matchesQuery;
      }),
    [category, normalizedQuery],
  );

  return (
    <PersonalPage
      pageHeading="帮助中心"
      title="帮助中心"
      description="先看看常见问题，找不到答案时，我们也在工单里继续帮你。"
      showBack={false}
      className="help-center-page"
      width="wide"
    >
      <section className="rounded-[var(--radius-hero)] bg-brand-bg px-5 py-8 text-center sm:px-8 sm:py-10">
        <p className="text-xs font-semibold tracking-[0.16em] text-brand">HUOJUE AI SUPPORT</p>
        <h2 className="mt-3 text-2xl font-bold tracking-[-0.02em] text-[color:var(--text-strong)] sm:text-3xl">
          你想了解什么？
        </h2>
        <p className="mx-auto mt-2 max-w-[520px] text-sm leading-6 text-[color:var(--text-muted)]">
          从第一次创作到积分和订单，常见答案都整理在这里。
        </p>
        <div className="mt-6">
          <HelpSearch value={query} onChange={setQuery} />
        </div>
      </section>

      <section className="mt-8" aria-labelledby="help-categories-title">
        <div className="mb-4 flex items-end justify-between gap-4">
          <div>
            <h2 id="help-categories-title" className="text-base font-bold text-[color:var(--text-strong)]">
              按主题查找
            </h2>
            <p className="mt-1 text-xs text-[color:var(--text-muted)]">选择一个主题，快速筛选相关问题。</p>
          </div>
          <button
            type="button"
            onClick={() => setCategory('all')}
            className="text-xs font-semibold text-brand hover:text-brand-hover"
          >
            查看全部
          </button>
        </div>
        <div className="grid grid-cols-4 gap-3 max-[760px]:grid-cols-2 max-[420px]:grid-cols-1">
          {HELP_CATEGORIES.map((item) => (
            <HelpCategoryCard
              key={item.id}
              {...item}
              active={category === item.id}
              onClick={() => setCategory(item.id)}
            />
          ))}
        </div>
      </section>

      <section className="mt-8" aria-labelledby="help-faq-title">
        <div className="mb-4 flex items-end justify-between gap-4">
          <div>
            <h2 id="help-faq-title" className="text-base font-bold text-[color:var(--text-strong)]">
              常见问题
            </h2>
            <p className="mt-1 text-xs text-[color:var(--text-muted)]">
              {visibleArticles.length > 0 ? `共找到 ${visibleArticles.length} 个相关问题` : '换个关键词试试'}
            </p>
          </div>
          {category !== 'all' && (
            <span className="rounded-full bg-surface px-3 py-1 text-xs text-[color:var(--text-muted)]">
              {HELP_CATEGORIES.find((item) => item.id === category)?.label}
            </span>
          )}
        </div>

        <div className="rounded-[var(--radius-card)] border border-border bg-card px-4 sm:px-6">
          {visibleArticles.length > 0 ? (
            visibleArticles.map((article) => <HelpFaqItem key={article.id} {...article} />)
          ) : (
            <div className="py-12 text-center">
              <p className="text-sm font-semibold text-[color:var(--text-strong)]">暂时没有匹配的答案</p>
              <p className="mt-2 text-xs text-[color:var(--text-muted)]">可以清空搜索，或直接提交问题获得帮助。</p>
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  setCategory('all');
                }}
                className="mt-4 text-sm font-semibold text-brand hover:text-brand-hover"
              >
                清空筛选
              </button>
            </div>
          )}
        </div>
      </section>

      <HelpContactCard>
        <p className="text-sm font-bold text-[color:var(--text-strong)]">还是没找到答案？</p>
        <p className="mt-1 text-sm leading-6 text-[color:var(--text-muted)]">
          登录后提交工单，我们会在同一条对话里跟进处理。也可以先去<Link className="font-semibold text-brand hover:text-brand-hover" to="/workbench">工作台</Link>继续创作。
        </p>
      </HelpContactCard>
    </PersonalPage>
  );
}
