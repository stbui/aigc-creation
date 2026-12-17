export interface Scene {
  name: string;
  url: string;
  category?: string;
}

function backgrounds(category: string, prefix: string, names: string[]): Scene[] {
  return names.map((name, index) => ({
    category,
    name,
    url: 'https://cos.huotu333.cn/images/relight-scene/' + prefix + '-' + String(index + 1).padStart(2, '0') + '.webp',
  }));
}

export const backgroundsList = [
  ...backgrounds('室内', 'rs-in', [
    '温馨客厅', '北欧卧室', '落窗咖啡馆', '网红服装店', '艺术展览馆',
    '复古书房', '原木餐厨', '绿植阳光房', '撞色窗帘', '入户玄关',
    '民宿民俗', '工业风Loft', '暖色卧室', '落窗客厅', '草编复古',
    '画廊白墙', '木质楼梯', '飘窗午后', '奶油客厅', '中古客厅',
    '亲子游戏室', '日式茶室', '少女粉室', '健身镜房', '莫兰迪卧',
    '开放厨岛', '侘寂空间', '圣诞客厅', '和风纸窗', '暖冬壁炉',
  ]),
  ...backgrounds('室外', 'rs-out', [
    '礁石海岸', '蔚蓝沙滩', '远山湖畔', '夏日绣球', '绣球花桥',
    '济州海岸', '樱花长街', '蔷薇花墙', '绿荫小径', '巴黎街角',
    '上海弄堂', '英伦街边', '网红庭院', '秋日落叶', '银杏大道',
    '雪山雪地', '冬日松林', '向日葵田', '油菜花田', '海岛栈道',
    '古镇水乡', '草原公路', '薰衣草园', '枫桥红叶', '亲子草坪',
    '灯塔礁岸', '胡同砖墙', '芦苇荡边', '圣托里尼', '雨后街巷',
  ]),
  ...backgrounds('纯色', 'rs-sd', [
    '淡蓝渐变', '芭比粉色', '藕荷渐变', '克莱因蓝', '奶油白调',
    '雾霾蓝灰', '燕麦米色', '牛油果绿', '暮光紫调', '姜黄暖调',
    '高级灰雾', '焦糖棕调', '薄荷绿意', '粉色肌理', '红色渐变',
    '红白拼色', '粉紫拼色', '蓝粉撞色', '双色撞墙', '奶油杏调',
    '雾蓝渐层', '暖棕咖色', '鹅黄明亮', '珊瑚橘调', '深空蓝调',
    '裸杏亲子', '青瓷灰绿', '暖橘拼灰', '丁香淡紫', '墨黑哑光',
  ]),
];

// Store files separately so favorites can reference uploads without duplicating image data.
export interface SavedScene { id: string; name: string; file: File }

export function sceneFiles(owner: string, additions?: SavedScene[], removeId?: string): Promise<SavedScene[]> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('huojue-scene-swap', 1);
    request.onupgradeneeded = () => request.result.createObjectStore('uploads');
    request.onerror = () => reject(request.error);
    request.onsuccess = () => {
      const db = request.result;
      const transaction = db.transaction('uploads', additions || removeId ? 'readwrite' : 'readonly');
      const store = transaction.objectStore('uploads');
      const read = store.get(owner);
      let items: SavedScene[] = [];
      read.onsuccess = () => {
        items = read.result ?? [];
        if (removeId) {
          items = items.filter(item => item.id !== removeId);
          store.put(items, owner);
        } else if (additions) {
          items = [...additions, ...items].slice(0, 100);
          store.put(items, owner);
        }
      };
      transaction.oncomplete = () => resolve(items);
      transaction.onabort = () => reject(transaction.error);
      db.close();
    };
  });
}
