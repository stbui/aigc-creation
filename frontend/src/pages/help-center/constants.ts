import type { LucideIcon } from 'lucide-react';
import { BookOpen, CircleHelp, Coins, MessageCircleQuestion } from 'lucide-react';

export const HELP_CENTER_META = {
  title: '帮助中心 · 货觉AI',
  description: '查找创作、积分、订单与账号相关的常见问题。',
};

export type HelpCategoryId = 'getting-started' | 'creation' | 'credits' | 'account';

export interface HelpCategory {
  id: HelpCategoryId;
  label: string;
  description: string;
  icon: LucideIcon;
}

export interface HelpArticle {
  id: string;
  category: HelpCategoryId;
  question: string;
  answer: string;
}

export const HELP_CATEGORIES: HelpCategory[] = [
  {
    id: 'getting-started',
    label: '快速开始',
    description: '第一次使用？从这里开始。',
    icon: BookOpen,
  },
  {
    id: 'creation',
    label: '创作工具',
    description: '上传、提示词与生成结果。',
    icon: CircleHelp,
  },
  {
    id: 'credits',
    label: '积分与订单',
    description: '套餐、扣费与支付记录。',
    icon: Coins,
  },
  {
    id: 'account',
    label: '账号与服务',
    description: '登录、作品和联系客服。',
    icon: MessageCircleQuestion,
  },
];

export const HELP_ARTICLES: HelpArticle[] = [
  {
    id: 'start-creating',
    category: 'getting-started',
    question: '如何开始一次创作？',
    answer:
      '打开工作台，选择适合你的工具，按页面提示上传参考图或填写描述，再点击生成。首次使用可以从商品主图、背景移除等单图工具开始。',
  },
  {
    id: 'login-required',
    category: 'getting-started',
    question: '浏览工具需要先登录吗？',
    answer:
      '工具页面可以先浏览。提交生成、查看作品、管理积分和提交工单时需要登录；点击对应操作后，页面会提示你登录或注册。',
  },
  {
    id: 'prompt-writing',
    category: 'creation',
    question: '怎样写出更稳定的提示词？',
    answer:
      '建议按“主体 + 场景 + 构图 + 风格 + 约束”描述，先写清楚想保留的商品特征，再补充背景、光线和画面比例。不要把多个完全不同的目标塞进同一次生成。',
  },
  {
    id: 'upload-requirements',
    category: 'creation',
    question: '上传图片有什么要求？',
    answer:
      '不同工具的图片数量、格式和大小限制可能不同，以当前工具页面的上传提示为准。图片主体越清晰、遮挡越少，通常越有利于得到稳定结果。',
  },
  {
    id: 'failed-task',
    category: 'creation',
    question: '生成失败了怎么办？',
    answer:
      '先确认图片和参数符合当前工具的提示，再尝试重新提交。如果任务失败，系统会按任务规则处理对应消耗；如果长时间显示处理中或状态不明确，请保留任务信息并联系客服。',
  },
  {
    id: 'credit-deduction',
    category: 'credits',
    question: '积分什么时候扣除？',
    answer:
      '提交创作时会按当前工具的消耗标准预留积分。任务失败时会按规则退回；具体消耗以当前工具页和结算信息为准。',
  },
  {
    id: 'order-history',
    category: 'credits',
    question: '在哪里查看购买和支付记录？',
    answer:
      '购买套餐后，可以在“我的订单”查看订单与支付记录，在“积分明细”查看积分到账、消耗和退回记录。',
  },
  {
    id: 'contact-support',
    category: 'account',
    question: '如何联系人工客服？',
    answer:
      '点击本页的“提交问题”或首页底部的“联系客服”，登录后填写问题类型、标题和描述。提交后可以在“我的工单”继续查看回复和补充信息。',
  },
  {
    id: 'works-history',
    category: 'account',
    question: '生成后的作品在哪里？',
    answer:
      '登录后可以在“我的作品”查看历史生成结果。建议及时下载需要交付的文件，并在作品列表中确认生成状态。',
  },
];
