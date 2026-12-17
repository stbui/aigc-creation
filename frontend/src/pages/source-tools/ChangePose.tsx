import { useEffect, useRef, useState } from 'react';
import { useAuth } from '~/context/AuthContext';
import { useProject } from '~/hooks/useProject';
import { assetsApi, promptToolsApi } from '~/lib/api';
import { promptToolErrorMessage } from '~/lib/promptToolMessages';
import { Dialog, DialogContent, DialogTitle } from '~/ui';
import { PoseUpload } from './PoseLibrary';
import { poseActive, togglePose } from './pose-options';
import { SchemaFieldControl } from './SchemaFieldControl';
import { textPoseCount } from './schema-logic';
import type { useSchemaToolState } from './schema-hooks';
import type { SchemaField, SchemaTool } from './schema-types';
import './change-pose.css';

type Props = { tool: SchemaTool; state: ReturnType<typeof useSchemaToolState>; owner: string; open: () => void };

export function ChangePose(props: Props) {
  return <PoseForm key={props.state.images.u1?.[0]?.id ?? 'empty'} {...props} />;
}

function PoseForm({ tool, state, owner, open }: Props) {
  const { values, setValue } = state;
  const [mode, frame, angles, gestures, description] = tool.sections[0].fields;
  const hot = tool.sections[1].fields[0];
  const chips = Array.isArray(values['pose-chips']) ? values['pose-chips'] : [];
  const styles = Array.isArray(values['pose-styles']) ? values['pose-styles'] : [];
  const first = state.images.u1?.[0];
  const refs = state.images['u-pose'] ?? [];
  const [dialog, display] = useState('');
  const [busy, start] = useState('');
  const [error, report] = useState('');
  const [batch, recommend] = useState<string[]>([]);
  const seen = useRef<string[]>([]);
  const latest = useRef('');
  const mounted = useRef(false);
  const asset = useRef('');
  const { token, openLogin } = useAuth();
  const { ensureProject } = useProject();
  useEffect(() => {
    mounted.current = true;
    setValue('pose-styles', []);
    return () => { mounted.current = false; };
  }, [setValue]);
  useEffect(() => { latest.current = String(values[description.id] ?? ''); }, [values, description]);

  async function analyze(action: 'write' | 'style') {
    if (busy) return;
    if (!first) return report('请先上传模特图');
    if (!token) return openLogin();
    report('');
    start(action);
    try {
      if (!asset.current) {
        const response = await fetch(first.url);
        if (!response.ok) throw new Error();
        const blob = await response.blob();
        if (!mounted.current) return;
        const project = await ensureProject();
        if (!mounted.current) return;
        const file = new File([blob], first.sample ? first.name + '.png' : first.name, { type: blob.type });
        asset.current = (await assetsApi.upload(file, project)).id;
      }
      if (!mounted.current) return;
      const instruction = action === 'write'
        ? '根据模特和服装，写出三组适合展示的不同姿势，描述身体朝向、手势与神态。只输出三行中文，一行一组，不加标题。'
        : '分析模特服装，推荐四组不同的电商爆款拍摄风格。只输出四行中文，每行格式为风格名：动作、表情和拍摄说明。排除：' + seen.current.join('、');
      const { text } = await promptToolsApi.imageToPrompt(asset.current, instruction.slice(0, 200));
      if (!mounted.current) return;
      const lines = [...new Set(text.split(/\n/).map(line => line.replace(/^[\s\-*·•\d.、)）]+/, '').trim()).filter(Boolean))];
      if (action === 'write') {
        if (!lines.length) return report('AI 帮写失败，请重试');
        setValue(mode.id, '文字换姿');
        setValue(description.id, [latest.current.trim(), ...lines.slice(0, 3)].filter(Boolean).join('\n').slice(0, 2000));
      } else {
        const fresh = lines.filter(line => !seen.current.includes(line.split(/[：:]/)[0])).slice(0, 4);
        if (fresh.length !== 4) return report('未获得 4 组新风格，请重试');
        seen.current.unshift(...fresh.map(line => line.split(/[：:]/)[0]));
        recommend(fresh);
      }
    } catch (cause) {
      if (mounted.current) report(promptToolErrorMessage(cause, 'image'));
    } finally { if (mounted.current) start(''); }
  }

  function fieldControl(field: SchemaField) {
    return <SchemaFieldControl tool={tool} field={field} values={values} value={values[field.id]} hideLabel
      hasImages={!!first} onChange={value => setValue(field.id, value)} />;
  }
  const cards = <div className="pose-styles">{[...new Set([...styles.filter(style => !batch.includes(style)), ...batch])].map(style =>
    <button key={style} role="checkbox" aria-checked={styles.includes(style)} onClick={() => setValue('pose-styles',
      styles.includes(style) ? styles.filter(item => item !== style) : styles.concat(style))}>{style}</button>)}</div>;
  const summary = '已选 ' + styles.length + ' 种风格 · 总张数按风格数倍增';
  return <>
    <section className="pose-config">
      <h3>参考姿势</h3>
      <b>构图范围</b> <small>换姿后按哪种取景出图</small>
      <div className="pose-frame">{frame.options?.map(option => <button key={option.label} aria-pressed={values[frame.id] === option.label}
        onClick={() => setValue(frame.id, option.label)}><b>{option.label}</b><small>{option.desc}</small></button>)}</div>
      {[angles, gestures].map(field => <div key={field.id}>
        <b>{field.label}</b> <small>{field === angles ? '点选后切到文字换姿，人 / 衣服 / 脸不变，每项各出一组' : '先点角度再点手势会并到这些角度里；再点别的手势，每个角度各多一组'}</small>
        <div className="pose-row">{field.options?.map(({ label }) => <button key={label} aria-pressed={poseActive(chips, label)} onClick={() => {
          setValue(mode.id, '文字换姿');
          setValue('pose-chips', togglePose(chips, label));
        }}>{label}</button>)}</div>
      </div>)}
      {fieldControl(mode)}
      {values[mode.id] === '智能换姿' && <div className="pose-smart"><span><b>✓ 一键生成多姿势模特图</b><small>无需输入文字或姿势参考图</small>智能生成 4 组姿势</span>
        {[1,2,3].map(id => <img key={id} alt="" src={'https://cos.huotu333.cn/images/workbench/samples/m' + id + '.png'} />)}</div>}
      {values[mode.id] === '文字换姿' && <>
        {chips.length > 0 && <>已添加 {chips.length} 条 · 每条为一组姿势<div className="pose-row">{chips.map(chip => <button key={chip} title="移除这组姿势"
          onClick={() => setValue('pose-chips', chips.filter(item => item !== chip))}>{chip.replace(/^·/, '')} ×</button>)}</div></>}
        {fieldControl(description)}
        <div className="pose-row"><button disabled={!first || !!busy} title={first ? 'AI 观察模特图与服装，写出 3 组适合展示的姿势' : '请先上传模特图'} onClick={() => analyze('write')}>{busy === 'write' ? '帮写中…' : 'AI 帮写'}</button>共 {textPoseCount(values)} 组姿势</div>
      </>}
      {values[mode.id] === '以图换姿' && <>
        <button className="pose-picker" onClick={open}>选择目标姿势的模特图<small>可选择多个模特及姿势</small></button>
        <div className="pose-row"><PoseUpload state={state} owner={owner} /><button disabled title="即将开放">手机上传</button>
          {!!refs.length && <button title="预览已选姿势" onClick={() => display('已选姿势')}>已选 {refs.length} 个姿势</button>}</div>
        <div className="rt-images">{refs.map(ref => <div key={ref.id}><button aria-label="预览已选姿势" onClick={() => display('已选姿势')}><img src={ref.url} alt={ref.name} /></button><button aria-label="移除姿势" onClick={() => state.removeImage('u-pose', ref.id)}>×</button></div>)}</div>
        <small>{tool.uploads[1].tips.join('；')}</small>
        {state.errors['upload-u-pose'] && <p role="alert">{state.errors['upload-u-pose']}</p>}
      </>}
    </section>
    <section className="pose-config"><h3>附加功能</h3>{fieldControl(hot)}
      {!!values[hot.id] && <>
        <div className="pose-row"><button disabled={!!busy} onClick={() => analyze('style')}>{busy === 'style' ? '爆款风格生成中...' : batch.length ? '换一批风格' : '爆款风格分析'}</button>
          {!!batch.length && <button onClick={() => display(hot.label)}>放大查看风格</button>}</div>
        {busy === 'style' && <p>正在分析模特图与电商爆款趋势…</p>}
        {cards}{!!batch.length && <small>{summary}</small>}
      </>}
      {error && <p role="alert">{error}</p>}
    </section>
    <Dialog open={!!dialog} onOpenChange={visible => !visible && display('')}>
      <DialogContent><DialogTitle>{dialog}</DialogTitle>
        {dialog === hot.label ? <>{cards}{summary}</> : <div className="pose-grid">{refs.map(ref => <article key={ref.id}><img src={ref.url} alt={ref.name} /><button aria-label="移除" onClick={() => state.removeImage('u-pose', ref.id)}>×</button></article>)}</div>}
        <button onClick={() => display('')}>{dialog === hot.label ? '完成' : '确定'}</button>
      </DialogContent>
    </Dialog>
  </>;
}
