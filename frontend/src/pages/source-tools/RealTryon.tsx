import { CameraLens } from './CameraLens';
import { ExclusiveShoot } from './ExclusiveShoot';
import { ChangePose } from './ChangePose';
import { PoseLibrary } from './PoseLibrary';
import { BodyAdjust } from './BodyAdjust';
import { RecolorEntry, RecolorPanel, recolorSelection } from './GarmentRecolor';
import { SetFission } from './SetFission';
import { SceneMatch, SceneWords } from './SceneMatch';
import { LookbookOptions, LookbookSamples, LookbookSuggestions } from './Lookbook';
import { GarmentOptions } from './GarmentOptions';
import { SceneCatalog } from './SceneCatalog';
import { FaceCatalog, FaceOptions } from './FaceSwapWorkspace';
import { SwapConfirm } from './SwapConfirm';
import { Fragment, type ReactNode, useEffect, useRef, useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { useAuth, useLoginModalState } from '~/context/AuthContext';
import { SplitPanel } from '~/components/SplitPanel';
import { Dialog, DialogContent, DialogTitle } from '~/ui';
import { SchemaFieldControl } from './SchemaFieldControl';
import { SCHEMA_TOOLS_MODEL } from './SCHEMA_TOOLS_MODEL';
import { SwapOptions, SwapGuide, SwapOutput } from './SwapModel';
import { TryonCatalog } from './TryonCatalog';
import { useSchemaToolState } from './schema-hooks';
import {
  OUTPUT_KEYS,
  uploadLimit,
  schemaTotalImages,
  schemaTotalHint,
  schemaPointsPerImage,
  resolvePoints,
} from './schema-logic';
import type { SchemaImage, SchemaTool, SchemaUpload } from './schema-types';
import './real-tryon.css';
import './lookbook.css';

function Upload({
  clothing,
  shoe,
  lookbook,
  standardUpload,
  scene,
  swap,
  slot,
  state,
  openCatalog,
}: {
  shoe: boolean;
  clothing: boolean;
  lookbook: boolean;
  standardUpload: boolean;
  scene: boolean;
  swap: boolean;
  slot: SchemaUpload;
  state: ReturnType<typeof useSchemaToolState>;
  openCatalog: () => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const { token, openLogin } = useAuth();
  const { loginOpen } = useLoginModalState();
  const [pending, setPending] = useState<File[]>();
  const [tips, setTips] = useState(false);
  const [tip, setTip] = useState(0);
  const [samples, setSamples] = useState(true);
  const sampleLabel = samples ? '隐藏推荐示例' : lookbook ? '显示推荐示例' : '展开推荐示例';
  const [preview, setPreview] = useState<SchemaImage>();
  const model = slot.picker === 'model';
  const images = state.images[slot.id] || [];
  const full = images.length >= slot.max && !(standardUpload && !shoe && slot.max === 1);
  const index = images.findIndex((image) => image.id === preview?.id);
  const gallery = swap && !model && images.length > 1;
  function navigate(direction: number) {
    setPreview(images[(index + direction + images.length) % images.length]);
  }
  useEffect(() => {
    if (!loginOpen && !token) setPending(undefined);
  }, [loginOpen, token]);
  useEffect(() => {
    if (slot.tips.length < 2) return;
    const interval = setInterval(() => setTip((index) => (index + 1) % slot.tips.length), 2800);
    return () => clearInterval(interval);
  }, [slot]);
  function upload(files: File[] = []) {
    if (full) return;
    if (!model && !token) {
      setPending(files);
      openLogin();
      return;
    }
    if (files.length) state.addFiles(slot.id, files);
    else input.current?.click();
  }
  const channels = (
    <div className="rt-actions">
      <input
        hidden
        ref={input}
        type="file"
        multiple={shoe || slot.max > 1}
        accept={model ? 'image/*' : 'image/jpeg,image/png,image/webp'}
        onChange={(event) => {
          if (event.target.files?.length) upload(Array.from(event.target.files));
          event.target.value = '';
        }}
      />
      {swap && !model && !standardUpload ? (
        <button className="swap-drop" disabled={full} onClick={() => upload()}>
          ＋ 上传 / 拖拽
        </button>
      ) : (
        <button disabled={full} onClick={() => upload()}>
          + 本地上传
        </button>
      )}
      <button
        disabled={!model || full}
        title={model ? undefined : '即将开放'}
        onClick={openCatalog}
      >
        从素材库导入
      </button>
      {scene && slot.id === 'u2' && (
        <button disabled={full} onClick={openCatalog}>选择参考场景图</button>
      )}
      <button disabled title="即将开放">
        手机上传
      </button>
    </div>
  );
  return (
    <section
      onDragOver={(event) => event.preventDefault()}
      onDrop={(event) => {
        event.preventDefault();
        if (!model && event.dataTransfer.files.length) upload(Array.from(event.dataTransfer.files));
      }}
    >
      {shoe && !model ? <h3>上传 / 拖拽</h3> : <h3>
        {!lookbook && !clothing && (model || swap) && slot.required && <i>* </i>}
        {clothing && <span>上传服装<i>（*必填）</i></span>}
        {lookbook ? <><span>{slot.label}</span><i>{slot.id === 'u1' ? '（*必填）' : ' *'}</i></> : !clothing && slot.label}
        {slot.required === false && <small>（非必填）</small>}
      </h3>}
      {!model && slot.description && <p className="schema-hint">{slot.description}</p>}
      <div className={swap ? 'swap-upload' : undefined}>
      {swap && !shoe && !model && slot.required && slot.max > 1 && <small className="swap-badge">{clothing ? '支持多款（最多 5 款）' : '支持多图（最多 ' + slot.max + ' 张）'}</small>}
      {!model && channels}
      {model && !images.length && (
        <button className="tryon-model-entry" onClick={openCatalog}>
          <span>＋</span>
          <span className="tryon-entry-text">
            <strong>{swap ? '选择模特参考图' : '模特图'}</strong>
            <span>{swap && !shoe ? '从 AI 模特库挑选或本地上传一位目标模特' : slot.description}</span>
          </span>
        </button>
      )}
      {!!images.length && (
        <div className="rt-images">
          {images.map((image) => (
            <div key={image.id}>
              {swap && model ? <img src={image.url} alt={image.name} /> : (
              <button title="查看大图" onClick={() => setPreview(image)}>
                <img src={image.url} alt={image.name} />
                {swap && <Eye size={14} />}
              </button>
              )}
              <button
                aria-label={'移除 ' + image.name}
                onClick={() => state.removeImage(slot.id, image.id)}
              >
                ×
              </button>
            </div>
          ))}
          {swap && !model && <span>{images.length}/{slot.max}</span>}
        </div>
      )}
      {model && shoe ? channels : model ? (
        <div className="rt-model-actions">
          <button type="button" disabled={full} onClick={() => upload()}>+ 本地上传</button>
          <button type="button" disabled={full} onClick={openCatalog}>从 AI 模特库挑选</button>
          <button type="button" disabled title="即将开放">手机上传</button>
        </div>
      ) : (
        <>
          {slot.samples.length > 0 && <div className="rt-samples">
            <button
              aria-label={sampleLabel}
              title={sampleLabel}
              onClick={() => setSamples(!samples)}
            >
              {samples ? <EyeOff size={14} /> : <Eye size={14} />}
            </button>
            {samples && (
              <>
                <span>推荐示例</span>
                {lookbook ? <LookbookSamples slot={slot} state={state} /> : slot.samples.map((sample) => {
                  const selected = images.find((image) => image.url === sample.url);
                  return (
                    <button
                      key={sample.url}
                      title={sample.url}
                      disabled={full && !selected}
                      aria-pressed={!!selected}
                      onClick={() =>
                        selected
                          ? state.removeImage(slot.id, selected.id)
                          : state.addSample(slot.id, sample)
                      }
                    >
                      <img src={sample.url} alt={sample.name} />
                      {swap && <span>{sample.name}</span>}
                    </button>
                  );
                })}
              </>
            )}
          </div>}
          <div className="rt-tips">
            <b>Tips.</b>
            <span>{slot.tips[tip]}</span>
            {!shoe && (!lookbook || slot.tips.length > 1) && <button onClick={() => setTips(true)}>更多 ›</button>}
          </div>
        </>
      )}
      </div>
      {state.errors['upload-' + slot.id] && <p role="alert">{state.errors['upload-' + slot.id]}</p>}
      <Dialog open={tips} onOpenChange={setTips}>
        <DialogContent className={lookbook ? 'lookbook-tips' : undefined}>
          <DialogTitle>
            上传图片要求 <small>UPLOAD REQUIREMENTS</small>
          </DialogTitle>
          <p>01　jpg、png、webp 格式，不支持上传 gif</p>
          <p>02　图片分辨率小于 4096*4096，大小不超过 10MB</p>
          <h3>图片内容建议　CONTENT SUGGESTIONS</h3>
          {lookbook && <LookbookSuggestions />}
          <p>
            {!lookbook && '01　'}温馨提示：请确保上传图片为您本人拥有或已获授权的素材，避免包含未经授权的第三方商标 /
            品牌 / 版权内容；如因素材授权问题导致无法制作或产生纠纷，需由上传方自行承担。
          </p>
        </DialogContent>
      </Dialog>
      <Dialog
        open={!!preview}
        onOpenChange={(open) => {
          if (!open) setPreview(undefined);
        }}
      >
        <DialogContent
          className={gallery ? 'swap-gallery' : undefined}
          onKeyDown={(event) => {
            if (!gallery) return;
            if (event.key === 'ArrowLeft') navigate(-1);
            if (event.key === 'ArrowRight') navigate(1);
          }}
        >
          <DialogTitle>
            {gallery ? '图' + (index + 1) + ' / ' + images.length : '查看大图'}
          </DialogTitle>
          {gallery && (
            <>
              <button aria-label="上一张" onClick={() => navigate(-1)}>
                ‹
              </button>
              <button aria-label="下一张" onClick={() => navigate(1)}>
                ›
              </button>
            </>
          )}
          {preview && <img className="schema-preview-image" src={preview.url} alt={preview.name} />}
        </DialogContent>
      </Dialog>
      <Dialog
        open={!!pending && !!token}
        onOpenChange={(open) => {
          if (!open) setPending(undefined);
        }}
      >
        <DialogContent>
          <DialogTitle>继续上传</DialogTitle>
          <p>
            {pending?.length
              ? '登录成功。已选择 ' + pending.length + ' 张图片，是否继续上传？'
              : '登录成功。是否继续选择并上传图片？'}
          </p>
          <button onClick={() => setPending(undefined)}>取消</button>
          <button
            onClick={() => {
              upload(pending);
              setPending(undefined);
            }}
          >
            继续上传
          </button>
        </DialogContent>
      </Dialog>
    </section>
  );
}

export function RealTryon({ tool, children }: { tool: SchemaTool; children?: ReactNode }) {
  const shoe = tool.slug === 'shoe-tryon';
  const exclusive = tool.slug === 'exclusive-shoot';
  const face = tool.slug === 'face-swap';
  const pose = tool.slug === 'change-pose';
  const scene = tool.slug === 'scene-swap';
  const garment = tool.slug === 'garment-set';
  const lookbook = tool.slug === 'lookbook';
  const match = tool.slug === 'scene-match';
  const fission = tool.slug === 'set-fission';
  const swap = tool.slug !== 'real-tryon';
  const standardUpload = swap && !face && tool.slug !== 'swap-model';
  const [session, setSession] = useState(0);
  const state = useSchemaToolState(tool);
  const total = schemaTotalImages(tool, state.values, state.images);
  const { values, setValue, missingSteps } = state;
  const { token, email, openLogin } = useAuth();
  const [catalog, setCatalog] = useState(false);
  const [requested, setRequested] = useState(false);
  const [unavailable, setUnavailable] = useState(false);
  const camera = SCHEMA_TOOLS_MODEL['real-tryon'].sections[2];
  const mode = tool.sections[0].fields[0];
  const recolor = tool.slug === 'garment-recolor' ? recolorSelection(state, mode) : undefined;
  const totalHint = tool.slug === 'camera-lens' || pose || fission || recolor || exclusive ? schemaTotalHint(tool, values, state.images) : undefined;
  const retainedFields = (() => {
    if (shoe) return [mode.id];
    if (pose) return [...tool.sections.slice(0, 2).flatMap(section => section.fields.map(field => field.id)), 'pose-chips'].filter(id => id in values);
    if (garment) return ['garmentset-f2'];
    if (lookbook) return ['lookbook-f2'];
    return standardUpload || face ? [] : [mode.id, swap ? 'swapmodel-f1' : 'realtryon-f1'];
  })();
  const sections = (() => {
    switch (tool.slug) {
      case 'set-fission': return tool.sections.slice(6);
      case 'scene-match': return tool.sections.slice(2, 3);
      case 'camera-lens':
      case 'exclusive-shoot':
      case 'body-adjust':
      case 'garment-recolor':
      case 'lookbook':
      case 'garment-set': return [];
      case 'scene-swap': return tool.sections;
      case 'change-pose':
      case 'face-swap': return tool.sections.slice(2);
      case 'swap-model': return tool.sections.slice(3);
      default: return tool.sections.slice(1);
    }
  })();
  const points = resolvePoints(tool, values, state.images);
  const count = String(values[OUTPUT_KEYS.count]);
  function reset() {
    state.reset();
    if (face || standardUpload) setSession(value => value + 1);
    for (const id of [
      ...retainedFields,
      ...(swap && tool.outputs.model ? [OUTPUT_KEYS.model] : []),
      OUTPUT_KEYS.ratio,
      OUTPUT_KEYS.count,
      OUTPUT_KEYS.resolution,
    ])
      setValue(id, values[id]);
    setRequested(false);
    setUnavailable(false);
    setCatalog(false);
  }
  const form = (
        <aside className="source-tool-form">
          <header>
            <h1>
              {tool.title}{' '}
              <button aria-label="教程说明" title={tool.help}>
                ?
              </button>
            </h1>
            <button onClick={reset}>+ 新建任务</button>
          </header>
          <div key={lookbook ? tool.slug : session} className="source-tool-form-scroll schema-form-scroll">
            {shoe && <section>
              <h3><i>* </i>鞋靴商品图</h3>
              <div className="shoe-view-tabs" role="group" aria-label={mode.label}>
                {mode.options?.map(({ label }) => <button key={label} aria-pressed={values[mode.id] === label}
                  onClick={() => setValue(mode.id, label)}>{label}</button>)}
              </div>
            </section>}
            {!swap && (
              <section>
                <h3>生成模式</h3>
                <div className="tryon-tabs">
                  {mode.options?.map((option) => (
                    <button
                      key={option.label}
                      aria-pressed={values[mode.id] === option.label}
                      onClick={() => setValue(mode.id, option.label)}
                    >
                      {option.label}
                      {option.label === '内衣/童装' && <sup>NEW</sup>}
                    </button>
                  ))}
                </div>
                <p className="schema-hint">{mode.options?.[0].desc}</p>
              </section>
            )}
            {tool.uploads.filter(slot => exclusive ? slot.id === 'u1' : slot.picker !== 'face' && slot.id !== 'u-pose').map((slot, index) => (
              <Fragment key={slot.id}>
                {fission && index === 1 && <SetFission tool={tool} state={state} />}
                <Upload
                  clothing={exclusive}
                  shoe={shoe}
                  lookbook={lookbook}
                  standardUpload={standardUpload && tool.slug !== 'body-adjust'}
                  scene={scene}
                  swap={swap}
                  slot={shoe ? { ...slot, max: uploadLimit(tool, slot, values) } : slot}
                  state={state}
                  openCatalog={() => setCatalog(true)}
                />
              </Fragment>
            ))}
            {tool.slug === 'body-adjust' && <BodyAdjust tool={tool} state={state} />}
            {recolor && <RecolorEntry picker={recolor} open={() => setCatalog(true)} />}
            {tool.slug === 'camera-lens' && <CameraLens tool={tool} state={state} />}
            {exclusive && <ExclusiveShoot tool={tool} state={state} openModel={() => setCatalog(true)} />}
            {pose && <ChangePose tool={tool} state={state} owner={email ?? 'guest'} open={() => setCatalog(true)} />}
            {match && <SceneMatch tool={tool} state={state} open={catalog} toggle={() => setCatalog(value => !value)} />}
            {lookbook && <LookbookOptions key={session} tool={tool} state={state} />}
            {garment && <GarmentOptions tool={tool} state={state} />}
            {face && <FaceOptions tool={tool} state={state} open={() => setCatalog(true)} />}
            {tool.slug === 'swap-model' && <SwapOptions tool={tool} state={state} />}
            {sections.map((section) => (
              <section key={section.id}>
                <h3>{section.title}{(scene || fission || pose) && section.title === '补充要求' && '（非必填）'}</h3>
                {section.fields.map((field) =>
                  scene && field.kind === 'tabs' ? (
                    <div className="scene-options" key={field.id} role="group" aria-label={field.label}>
                      <span>{field.label}</span>
                      {field.options?.map(({ label }) => (
                        <button key={label} aria-pressed={values[field.id] === label}
                          onClick={() => setValue(field.id, label)}>{label}</button>
                      ))}
                    </div>
                  ) : field.kind === 'pills' ? (
                    <div key={field.id} className="rt-camera">
                      <span>{field.label}</span>
                      <div>
                        {(swap
                          ? camera.fields.find((item) => item.label === field.label)?.options
                          : field.options
                        )?.map((option) => (
                          <button
                            key={option.label}
                            aria-pressed={values[field.id] === option.label}
                            onClick={() => setValue(field.id, option.label)}
                          >
                            {option.label}
                            {option.image && (
                              <>
                                <Eye size={12} />
                                <span role="tooltip">
                                  <img loading="lazy" src={option.image} alt="" />
                                  {option.desc}
                                </span>
                              </>
                            )}
                          </button>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <SchemaFieldControl
                      key={field.id}
                      tool={tool}
                      hideLabel={(scene || fission || pose) && section.title === field.label}
                      field={field}
                      values={values}
                      value={values[field.id]}
                      hasImages={!!state.images.u1?.length}
                      onChange={(value) => setValue(field.id, value)}
                    />
                  ),
                )}
              </section>
            ))}
            <SchemaFieldControl
              tool={tool}
              field={{
                id: OUTPUT_KEYS.ratio,
                label: '生成比例',
                kind: 'ratio',
                required: true,
                options: tool.outputs.ratio?.options.map((label) => ({ label })),
              }}
              values={values}
              value={values[OUTPUT_KEYS.ratio]}
              hasImages={!!state.images.u1?.length}
              onChange={(value) => setValue(OUTPUT_KEYS.ratio, value)}
            />
            {!exclusive && totalHint && <p className="schema-hint">{totalHint}</p>}
            {match && state.images.u1?.length > 1 && (
              <p className="schema-hint">{state.images.u1.length} 张款式图 × 每张 {count} 张 = 共 {total} 张</p>
            )}
            {garment && Array.isArray(values['garmentset-f0']) && values['garmentset-f0'].length > 1 && (
              <p className="schema-hint">{values['garmentset-f0'].length} 个角度 × 每个角度 {count} 张 = 共 {total} 张</p>
            )}
            {(face || scene) && (state.images.u1?.length > 1 || state.images.u2?.length > 1) && (
              <p className="schema-hint">{state.images.u1?.length || 1} 张{scene ? '模特图' : '原图'} × {state.images.u2?.length || 1} 张{scene ? '场景' : '人脸'} × 每张 {count} 张 = 共 {total} 张</p>
            )}
            {swap && !shoe ? (
              <SwapOutput tool={tool} state={state} />
            ) : (
              <>
                {' '}
                <section>
                  <label>
                    生成张数{' '}
                    <span>
                      张数{' '}
                      <select
                        value={count}
                        onChange={(event) => setValue(OUTPUT_KEYS.count, event.target.value)}
                      >
                        {tool.outputs.count?.options.map((value) => (
                          <option key={value}>{value}</option>
                        ))}
                      </select>
                    </span>
                  </label>
                  <p className="schema-hint">共计 {count} 张</p>
                </section>
                <label>
                  分辨率{' '}
                  <span>
                    {schemaPointsPerImage(values, tool)} 点/张{' '}
                    <select
                      value={String(values[OUTPUT_KEYS.resolution])}
                      onChange={(event) => setValue(OUTPUT_KEYS.resolution, event.target.value)}
                    >
                      {tool.outputs.resolution?.options.map((value) => (
                        <option key={value}>{value}</option>
                      ))}
                    </select>
                  </span>
                </label>
              </>
            )}{' '}
          </div>
          <footer>
            约消耗 <b>{points}</b> 额度
            <div className="rt-submit">
              <button
                disabled={!state.canSubmit}
                onClick={() => {
                  setUnavailable(false);
                  if (swap) setRequested(true);
                  if (!token) openLogin();
                  else if (!swap) setUnavailable(true);
                }}
              >
                ✦ 开始生成 {total} 张　{points} 点数
              </button>
              {!exclusive && !!missingSteps.length && (
                <div role="status">
                  {missingSteps.length > 1 && <strong>还需完成 {missingSteps.length} 步</strong>}
                  {missingSteps.map((step, index) => (
                    <p key={step}>
                      {index + 1}　{step}
                    </p>
                  ))}
                </div>
              )}
            </div>
            {unavailable && state.canSubmit && <p role="alert">{tool.title}暂未接入生成服务</p>}
          </footer>
        </aside>
  );
  return (
    <SplitPanel
      title={tool.title}
      showTitle={false}
      paneWidth={lookbook ? undefined : 420}
      className={lookbook ? 'source-tool-workspace schema-tool-workspace' :
        'source-tool-workspace tryon-workspace rt' + (swap ? ' swap-model' : '')}
      pane={lookbook ? <div className="rt swap-model lookbook">{form}</div> : form}
      overlays={swap && (
        <SwapConfirm
          tool={tool}
          state={state}
          requested={requested}
          close={() => setRequested(false)}
          execute={() => {
            setRequested(false);
            setUnavailable(true);
          }}
        />
      )}
    >
      {children ?? <div className="rt-result">
        <header>
          <strong>AI创作结果</strong>
          <button>教程视频</button>
        </header>
        {swap ? (
          <SwapGuide tool={tool} />
        ) : (
          <section className="tryon-guide">
            <h2>真人图试衣 · 精准换装</h2>
            <p>商品原图 → AI 处理 → 专业成片</p>
            <ol>
              {['上传真人服饰图', '上传模特图', '开始生成'].map((name, index) => (
                <li key={name}>
                  0{index + 1} {name}
                </li>
              ))}
            </ol>
            <p>{tool.help}</p>
          </section>
        )}
        {catalog && pose && values[mode.id] === '以图换姿' && <PoseLibrary key={email} owner={email ?? 'guest'} state={state} close={() => setCatalog(false)} />}
        {catalog && face && <FaceCatalog state={state} close={() => setCatalog(false)} />}
        {catalog && scene && (
          <SceneCatalog key={email} owner={email ?? 'guest'} close={() => setCatalog(false)}
            pick={(item, file) => {
              if (file) state.addFiles('u2', [file], item);
              else state.addSample('u2', item);
              setCatalog(false);
            }} />
        )}
        {catalog && match && <SceneWords key={email} owner={email ?? 'guest'} state={state} close={() => setCatalog(false)} />}
        {catalog && recolor && <RecolorPanel picker={recolor} close={() => setCatalog(false)} />}
        {catalog && !face && (shoe || exclusive || !standardUpload) && (
          <TryonCatalog
            directPick={exclusive}
            initialCategory={shoe ? 'shoe_models' : 'ai_models'}
            close={() => setCatalog(false)}
            pick={(item) =>
              state.selectLibraryImage('u2', {
                id: item.catalog + '-' + item.id,
                name: item.name,
                url: item.src,
              })
            }
          />
        )}
      </div>}
    </SplitPanel>
  );
}
