// 地学会讯：状态、学会、地区、时间与关键词联动筛选；日程视图；本机关注（localStorage）；按打开当天重算召开状态。
(function () {
  'use strict';

  var buttons = Array.prototype.slice.call(document.querySelectorAll('.filter'));
  var groups = {
    upcoming: document.getElementById('group-upcoming'),
    ongoing: document.getElementById('group-ongoing'),
    pending: document.getElementById('group-pending'),
    past: document.getElementById('group-past')
  };
  var societySel = document.getElementById('f-society');
  var regionSel = document.getElementById('f-region');
  var timeSel = document.getElementById('f-time');
  var priceSel = document.getElementById('f-price');
  var levelSel = document.getElementById('f-level');
  var kwInput = document.getElementById('f-keyword');
  var summary = document.getElementById('results-summary');
  var resetButton = document.getElementById('reset-filters');
  var emptyReset = document.getElementById('empty-reset');
  var emptyState = document.getElementById('empty-state');
  var meetings = document.getElementById('meetings');
  var chips = document.getElementById('active-filters');
  var activeCount = document.getElementById('active-filter-count');
  var clearKeyword = document.getElementById('clear-keyword');
  var filterPanel = document.getElementById('filter-panel');
  var scheduleEl = document.getElementById('schedule-view');
  var viewButtons = Array.prototype.slice.call(document.querySelectorAll('.view-btn'));
  var followToggle = document.getElementById('follow-toggle');
  var followCount = document.getElementById('follow-count');
  var status = 'all';
  var view = 'list';
  var followOnly = false;

  if (!groups.upcoming || !groups.ongoing || !groups.pending || !groups.past || !societySel || !timeSel || !kwInput || !priceSel) return;

  /* —— 关注：仅保存在本机 localStorage，键名 geo-meetings-follows —— */
  var FOLLOW_KEY = 'geo-meetings-follows';
  var follows = [];
  try {
    var storedFollows = JSON.parse(localStorage.getItem(FOLLOW_KEY) || '[]');
    if (Array.isArray(storedFollows)) {
      follows = storedFollows.filter(function (name) { return typeof name === 'string'; });
    }
  } catch (err) {
    follows = [];
  }

  function saveFollows() {
    try { localStorage.setItem(FOLLOW_KEY, JSON.stringify(follows)); } catch (err) { /* 存储不可用时静默 */ }
  }

  function isFollowed(name) { return follows.indexOf(name) !== -1; }

  /* —— 地点 → 省 / 直辖市 / 线上 / 海外 / 待定 —— */
  var CITY_REGION = {
    '石家庄': '河北', '保定': '河北', '唐山': '河北', '秦皇岛': '河北', '邯郸': '河北', '邢台': '河北', '张家口': '河北', '承德': '河北', '沧州': '河北', '廊坊': '河北', '衡水': '河北',
    '太原': '山西', '大同': '山西', '晋中': '山西', '临汾': '山西', '运城': '山西', '长治': '山西', '忻州': '山西', '吕梁': '山西', '晋城': '山西', '朔州': '山西', '阳泉': '山西',
    '沈阳': '辽宁', '大连': '辽宁', '鞍山': '辽宁', '抚顺': '辽宁', '锦州': '辽宁', '营口': '辽宁', '丹东': '辽宁', '本溪': '辽宁', '盘锦': '辽宁', '铁岭': '辽宁', '葫芦岛': '辽宁',
    '长春': '吉林', '吉林市': '吉林', '四平': '吉林', '通化': '吉林', '白山': '吉林', '松原': '吉林', '白城': '吉林', '辽源': '吉林', '延边': '吉林',
    '哈尔滨': '黑龙江', '齐齐哈尔': '黑龙江', '牡丹江': '黑龙江', '佳木斯': '黑龙江', '大庆': '黑龙江', '绥化': '黑龙江', '黑河': '黑龙江',
    '南京': '江苏', '苏州': '江苏', '无锡': '江苏', '常州': '江苏', '徐州': '江苏', '南通': '江苏', '扬州': '江苏', '镇江': '江苏', '泰州': '江苏', '盐城': '江苏', '淮安': '江苏', '连云港': '江苏', '宿迁': '江苏',
    '杭州': '浙江', '宁波': '浙江', '温州': '浙江', '绍兴': '浙江', '嘉兴': '浙江', '湖州': '浙江', '金华': '浙江', '衢州': '浙江', '台州': '浙江', '丽水': '浙江', '舟山': '浙江', '义乌': '浙江',
    '合肥': '安徽', '芜湖': '安徽', '蚌埠': '安徽', '安庆': '安徽', '马鞍山': '安徽', '淮南': '安徽', '淮北': '安徽', '铜陵': '安徽', '阜阳': '安徽', '宿州': '安徽', '滁州': '安徽', '六安': '安徽',
    '福州': '福建', '厦门': '福建', '泉州': '福建', '石狮': '福建', '漳州': '福建', '莆田': '福建', '三明': '福建', '南平': '福建', '龙岩': '福建', '宁德': '福建', '晋江': '福建',
    '南昌': '江西', '萍乡': '江西', '九江': '江西', '景德镇': '江西', '赣州': '江西', '上饶': '江西', '宜春': '江西', '吉安': '江西', '抚州': '江西', '新余': '江西',
    '济南': '山东', '青岛': '山东', '烟台': '山东', '潍坊': '山东', '淄博': '山东', '临沂': '山东', '泰安': '山东', '威海': '山东', '日照': '山东', '德州': '山东', '聊城': '山东', '济宁': '山东',
    '郑州': '河南', '许昌': '河南', '洛阳': '河南', '开封': '河南', '新乡': '河南', '焦作': '河南', '南阳': '河南', '安阳': '河南', '平顶山': '河南', '商丘': '河南', '信阳': '河南',
    '武汉': '湖北', '宜昌': '湖北', '襄阳': '湖北', '荆州': '湖北', '黄石': '湖北', '十堰': '湖北', '荆门': '湖北', '鄂州': '湖北', '孝感': '湖北', '黄冈': '湖北', '咸宁': '湖北', '随州': '湖北', '恩施': '湖北',
    '长沙': '湖南', '岳阳': '湖南', '株洲': '湖南', '湘潭': '湖南', '衡阳': '湖南', '常德': '湖南', '益阳': '湖南', '郴州': '湖南', '永州': '湖南', '怀化': '湖南', '娄底': '湖南', '邵阳': '湖南', '张家界': '湖南',
    '广州': '广东', '深圳': '广东', '惠州': '广东', '肇庆': '广东', '珠海': '广东', '佛山': '广东', '东莞': '广东', '中山': '广东', '汕头': '广东', '湛江': '广东', '江门': '广东', '茂名': '广东', '揭阳': '广东', '潮州': '广东',
    '南宁': '广西', '桂林': '广西', '柳州': '广西', '北海': '广西', '梧州': '广西', '钦州': '广西', '玉林': '广西', '百色': '广西', '贺州': '广西',
    '海口': '海南', '三亚': '海南', '博鳌': '海南', '儋州': '海南', '琼海': '海南', '万宁': '海南', '文昌': '海南',
    '成都': '四川', '绵阳': '四川', '德阳': '四川', '宜宾': '四川', '泸州': '四川', '乐山': '四川', '南充': '四川', '自贡': '四川', '攀枝花': '四川', '达州': '四川', '遂宁': '四川',
    '贵阳': '贵州', '遵义': '贵州', '六盘水': '贵州', '安顺': '贵州', '毕节': '贵州', '铜仁': '贵州',
    '昆明': '云南', '大理': '云南', '丽江': '云南', '曲靖': '云南', '玉溪': '云南', '保山': '云南', '普洱': '云南',
    '西安': '陕西', '咸阳': '陕西', '宝鸡': '陕西', '延安': '陕西', '汉中': '陕西', '渭南': '陕西', '榆林': '陕西', '安康': '陕西', '商洛': '陕西', '铜川': '陕西',
    '兰州': '甘肃', '天水': '甘肃', '酒泉': '甘肃', '张掖': '甘肃', '武威': '甘肃', '平凉': '甘肃', '白银': '甘肃', '定西': '甘肃', '陇南': '甘肃', '嘉峪关': '甘肃',
    '西宁': '青海', '海东': '青海', '格尔木': '青海', '德令哈': '青海',
    '台北': '台湾', '高雄': '台湾', '台中': '台湾', '台南': '台湾', '新竹': '台湾', '基隆': '台湾', '新北': '台湾'
  };
  var OVERSEAS_RE = /(韩国|朝鲜|日本|新加坡|泰国|马来西亚|印度尼西亚|越南|印度|菲律宾|柬埔寨|缅甸|老挝|蒙古|巴基斯坦|孟加拉|斯里兰卡|尼泊尔|美国|加拿大|墨西哥|巴西|阿根廷|智利|秘鲁|英国|法国|德国|意大利|西班牙|荷兰|比利时|瑞士|瑞典|挪威|丹麦|芬兰|波兰|奥地利|希腊|葡萄牙|俄罗斯|土耳其|以色列|沙特|阿联酋|卡塔尔|埃及|南非|澳大利亚|新西兰|境外|海外|国外|香港|澳门)/;

  var PROVINCE_RE = /(河北|山西|辽宁|吉林|黑龙江|江苏|浙江|安徽|福建|江西|山东|河南|湖北|湖南|广东|海南|四川|贵州|云南|陕西|甘肃|青海|内蒙古|广西|西藏|宁夏|新疆|台湾)/;

  function regionOf(place) {
    var text = (place || '').trim();
    if (!text) return '待定';
    if (text.indexOf('待') !== -1 || text.indexOf('另行通知') !== -1 || text.indexOf('后续通知') !== -1 || text.indexOf('暂定') !== -1) return '待定';
    if (text.indexOf('线上') !== -1 || text.indexOf('网络') !== -1 || text.indexOf('视频') !== -1) return '线上';
    if (OVERSEAS_RE.test(text)) return '海外';
    if (text.indexOf('北京') !== -1) return '北京';
    if (text.indexOf('上海') !== -1) return '上海';
    if (text.indexOf('天津') !== -1) return '天津';
    if (text.indexOf('重庆') !== -1) return '重庆';
    var province = text.match(PROVINCE_RE);
    if (province) return province[1];
    var cities = Object.keys(CITY_REGION);
    for (var i = 0; i < cities.length; i += 1) {
      if (text.indexOf(cities[i]) !== -1) return CITY_REGION[cities[i]];
    }
    return '待定';
  }

  /* 卡片上只显示城市；完整地址留给地区判断 */
  function cityLabel(place) {
    var text = (place || '').trim();
    if (!text) return '地点待定';
    if (text.indexOf('线上') !== -1) return '线上';
    var overseas = text.match(OVERSEAS_RE);
    if (overseas) return overseas[0];
    var city = text.match(/([\u4e00-\u9fff]{2,8}?)市/);
    if (city) return city[1];
    if (text.indexOf('北京') !== -1) return '北京';
    if (text.indexOf('上海') !== -1) return '上海';
    if (text.indexOf('天津') !== -1) return '天津';
    if (text.indexOf('重庆') !== -1) return '重庆';
    return text.length > 6 ? text.slice(0, 6) : text;
  }

  /* —— 价格分档：代表价 = 学生价优先；无学生价用非会员 / 普通代表价。会员、早鸟、随行价不参与归类 —— */
  var FREE_RE = /(免费|不收注册费|不收会务费|不收会议费|不收费)/;

  /* 取“标签 + 金额”组合；标签后允许至多几个非数字字符（如“学生会员”“普通代表”） */
  function labeledAmount(text, label) {
    var re = new RegExp(label + '[^0-9；;，。/]{0,5}(\\d{2,6})');
    var match = text.match(re);
    return match ? parseInt(match[1], 10) : null;
  }

  /* 从“费用”详情文本里取代表价（元）；无可归类金额返回 null（→ 原文未写价格） */
  function representativeCost(costText) {
    var text = (costText || '').trim();
    if (!text) return null;
    var student = labeledAmount(text, '学生');
    if (student !== null) return student;
    var nonMember = labeledAmount(text, '非会员');
    if (nonMember !== null) return nonMember;
    var general = labeledAmount(text, '普通');
    if (general !== null) return general;
    if (FREE_RE.test(text)) return 0;
    return null;
  }

  function priceCategory(minCost) {
    if (minCost === null || minCost === undefined) return 'unknown';
    if (minCost === 0) return 'free';
    if (minCost <= 1000) return 'p1000';
    if (minCost <= 1500) return 'p1500';
    if (minCost <= 2000) return 'p2000';
    return 'p2000plus';
  }

  function parseCard(card) {
    var facts = {};
    Array.prototype.forEach.call(card.querySelectorAll('.fact'), function (row) {
      var dt = row.querySelector('dt');
      var dd = row.querySelector('dd');
      if (dt && dd) facts[dt.textContent.trim()] = dd.textContent.trim();
    });
    var nameEl = card.querySelector('.card-name');
    var placeEl = card.querySelector('.card-place');
    var dateEl = card.querySelector('.card-date');
    var placeShort = placeEl ? placeEl.textContent.trim() : '';
    return {
      el: card,
      name: nameEl ? nameEl.textContent.trim() : '',
      society: facts['学会'] || '中国地质学会',
      period: facts['报到与会期'] || facts['会期'] || '',
      dateText: dateEl ? dateEl.textContent.trim() : '',
      place: facts['详细地址'] || '',
      placeShort: placeShort,
      region: regionOf(facts['详细地址'] || placeShort),
      host: facts['主办'] || '',
      level: facts['会议等级'] || '',
      minCost: representativeCost(facts['费用']),
      price: priceCategory(representativeCost(facts['费用']))
    };
  }

  function timeCategory(period) {
    var match = period.match(/(\d{4})\s*[年-]\s*(\d{1,2})/);
    var year;
    var month;
    if (match) {
      year = parseInt(match[1], 10);
      month = parseInt(match[2], 10);
    } else {
      match = period.match(/(\d{1,2})-(\d{1,2})/);
      if (!match) return 'tbd';
      year = 2026;
      month = parseInt(match[1], 10);
    }
    if (year >= 2027) return 'y2027';
    if (year === 2026 && month === 11) return 'nov';
    if (year === 2026 && month === 12) return 'dec';
    return 'other';
  }

  /* 解析卡片展示日期里的第一个具体日期；定位不到“日”则返回 null（视为待定） */
  function parseStart(dateText, period) {
    var source = ((dateText || '') + ' ' + (period || '')).trim();
    var match = source.match(/(\d{4})\s*-\s*(\d{1,2})\s*-\s*(\d{1,2})/);
    if (match) return { y: parseInt(match[1], 10), m: parseInt(match[2], 10), d: parseInt(match[3], 10) };
    match = source.match(/(\d{1,2})\s*月\s*(\d{1,2})/);
    if (match) return { y: 2026, m: parseInt(match[1], 10), d: parseInt(match[2], 10) };
    /* 前方不能紧贴数字，避免把 “2026-12” 误读成 月26日 */
    match = source.match(/(?:^|[^\d])(\d{1,2})\s*-\s*(\d{1,2})/);
    if (match) return { y: 2026, m: parseInt(match[1], 10), d: parseInt(match[2], 10) };
    return null;
  }

  function startKeyOf(start) {
    return start ? start.y * 10000 + start.m * 100 + start.d : Infinity;
  }

  /* 解析会期结束日期：取“至”之后的日期；无“至”按当日结束（一日会） */
  function parseEnd(text, start) {
    if (!start) return null;
    var tail = String(text || '').trim().split(/至|—/).pop() || '';
    var match = tail.match(/(\d{4})\s*-\s*(\d{1,2})\s*-\s*(\d{1,2})/);
    if (match) return { y: parseInt(match[1], 10), m: parseInt(match[2], 10), d: parseInt(match[3], 10) };
    match = tail.match(/(?:^|[^\d])(\d{1,2})\s*-\s*(\d{1,2})/);
    if (match) return { y: start.y, m: parseInt(match[1], 10), d: parseInt(match[2], 10) };
    match = tail.match(/(\d{1,2})\s*月\s*(\d{1,2})/);
    if (match) return { y: start.y, m: parseInt(match[1], 10), d: parseInt(match[2], 10) };
    return { y: start.y, m: start.m, d: start.d };
  }

  function dateKeyOf(date) {
    return date ? date.y * 10000 + date.m * 100 + date.d : null;
  }

  /* —— 召开状态：以浏览器打开当天的本地日期为准 —— */
  /* 进行中：开始日期不晚于今天，且结束日期不早于今天（含今天开始、今天结束） */
  function isOngoing(start, end, todayKey) {
    if (!start) return false;
    if (startKeyOf(start) > todayKey) return false;
    var endKey = dateKeyOf(end);
    if (endKey !== null) return endKey >= todayKey;
    return true; /* 结束日期未知：已开始但未判结束，视为进行中 */
  }

  /* 是否已结束：结束日期早于今天；结束日期未知但开始日期早于今天；无明确日期返回 false（保持原分组） */
  function isEnded(start, end, todayKey) {
    if (!start) return false;
    var endKey = dateKeyOf(end);
    if (endKey !== null) return endKey < todayKey;
    return startKeyOf(start) < todayKey;
  }

  /* 结束满 15 天后撤下：不依赖下次抓取，打开页面时用本地日期计算 */
  var EXPIRE_DAYS = 15;

  function addDays(date, days) {
    var next = new Date(date.y, date.m - 1, date.d);
    next.setDate(next.getDate() + days);
    return { y: next.getFullYear(), m: next.getMonth() + 1, d: next.getDate() };
  }

  function isExpired(end, todayKey) {
    if (!end) return false;
    return dateKeyOf(addDays(end, EXPIRE_DAYS)) < todayKey;
  }

  function removeExpired(item) {
    var index = dataByGroup.upcoming.indexOf(item);
    if (index !== -1) dataByGroup.upcoming.splice(index, 1);
    if (item.el && item.el.parentNode) item.el.parentNode.removeChild(item.el);
  }

  function dateLabel(start) {
    var weekday = '日一二三四五六'.charAt(new Date(start.y, start.m - 1, start.d).getDay());
    var prefix = start.y === 2026 ? '' : start.y + '年';
    return prefix + start.m + '月' + start.d + '日 · 周' + weekday;
  }

  var dataByGroup = {};
  var societyNames = [];
  Object.keys(groups).forEach(function (groupName) {
    dataByGroup[groupName] = Array.prototype.map.call(groups[groupName].querySelectorAll('.card'), parseCard);
    dataByGroup[groupName].forEach(function (item) {
      item.home = groups[groupName];
      item.time = timeCategory((item.dateText || '') + ' ' + (item.period || ''));
      item.start = parseStart(item.dateText, item.period);
      item.end = parseEnd((item.dateText || '') + ' ' + (item.period || ''), item.start);
      item.startKey = startKeyOf(item.start);
      if (societyNames.indexOf(item.society) === -1) societyNames.push(item.society);
    });
  });

  /* —— 状态重算：每次都用浏览器当时的本地日期，不写死日期 —— */
  function currentTodayKey() {
    var now = new Date();
    return now.getFullYear() * 10000 + (now.getMonth() + 1) * 100 + now.getDate();
  }

  var TODAY_KEY = currentTodayKey();

  /* 按当天重算状态：进行中 / 已召开，并在状态变化后各归其组；可反复调用，每次点击视图都会先执行 */
  function setStatusTag(item, text, tagClass) {
    var statusEl = item.el.querySelector('.status');
    if (!statusEl) return;
    statusEl.textContent = text;
    statusEl.classList.remove('tag-upcoming', 'tag-ongoing', 'tag-past', 'tag-pending');
    statusEl.classList.add(tagClass);
  }

  function refreshToday() {
    TODAY_KEY = currentTodayKey();
    restoreList(); /* 先把卡片放回各分组，保证后续迁移与排序都在列表布局下进行 */
    var ongoingItems = [];
    var endedItems = [];
    var expiredItems = [];
    dataByGroup.upcoming.slice().forEach(function (item) {
      if (isExpired(item.end, TODAY_KEY)) {
        expiredItems.push(item);
        removeExpired(item);
        return;
      }
      var home; /* 本轮应属分组 */
      if (isOngoing(item.start, item.end, TODAY_KEY)) {
        setStatusTag(item, '进行中', 'tag-ongoing');
        home = groups.ongoing;
        ongoingItems.push(item);
      } else if (isEnded(item.start, item.end, TODAY_KEY)) {
        setStatusTag(item, '已召开', 'tag-past');
        home = groups.past;
        endedItems.push(item);
      } else {
        return; /* 仍属 upcoming：无日期，或开始日期晚于今天 */
      }
      item.home = home;
      home.appendChild(item.el);
    });
    var moved = ongoingItems.concat(endedItems);
    if (moved.length) {
      dataByGroup.upcoming = dataByGroup.upcoming.filter(function (item) {
        return moved.indexOf(item) === -1;
      });
      dataByGroup.ongoing = dataByGroup.ongoing.concat(ongoingItems);
      dataByGroup.past = dataByGroup.past.concat(endedItems);
    }
    sortGroups();
  }

  /* —— 列表默认排序：按开始日期从早到晚；无日期的排最后 —— */
  function sortGroups() {
    Object.keys(dataByGroup).forEach(function (groupName) {
      /* 就地排序数组，让数组顺序与列表 DOM 顺序一致；restoreList 按数组顺序重放即还原排序 */
      dataByGroup[groupName].sort(function (a, b) {
        var ka = a.start ? a.startKey : Infinity;
        var kb = b.start ? b.startKey : Infinity;
        if (ka !== kb) return ka - kb;
        return String(a.dateText).localeCompare(String(b.dateText));
      });
      dataByGroup[groupName].forEach(function (item) { groups[groupName].appendChild(item.el); });
    });
  }
  refreshToday();

  /* 关注名单只保留现存会议，清理历史残留 */
  var knownNames = {};
  Object.keys(dataByGroup).forEach(function (groupName) {
    dataByGroup[groupName].forEach(function (item) { knownNames[item.name] = true; });
  });
  follows = follows.filter(function (name) { return knownNames[name]; });
  saveFollows();

  function syncFollowButton(button, name) {
    var on = isFollowed(name);
    button.classList.toggle('is-followed', on);
    button.setAttribute('aria-pressed', on ? 'true' : 'false');
    button.textContent = on ? '★ 已关注' : '☆ 关注';
    button.title = on ? '取消关注' : '关注这个会议';
    button.setAttribute('aria-label', (on ? '取消关注：' : '关注：') + name);
  }

  function createFollowButton(item) {
    var button = document.createElement('button');
    button.type = 'button';
    button.className = 'follow-btn';
    button.setAttribute('data-name', item.name);
    button.addEventListener('click', function (event) {
      event.preventDefault(); /* 按钮在 summary 内，阻止展开详情 */
      event.stopPropagation();
      var index = follows.indexOf(item.name);
      if (index === -1) follows.push(item.name); else follows.splice(index, 1);
      saveFollows();
      syncFollowButton(button, item.name);
      updateFollowUI();
    });
    syncFollowButton(button, item.name);
    return button;
  }

  /* 每张卡片顶栏插入关注按钮（状态标签左侧），列表与日程共用同一节点 */
  Object.keys(dataByGroup).forEach(function (groupName) {
    dataByGroup[groupName].forEach(function (item) {
      var topline = item.el.querySelector('.card-topline');
      var statusEl = item.el.querySelector('.status');
      if (!topline || !statusEl) return;
      var actions = document.createElement('span');
      actions.className = 'topline-actions';
      /* 状态标签现位于 .topline-right 内，按钮组插到它前面，仍与其同组 */
      statusEl.parentNode.insertBefore(actions, statusEl);
      actions.appendChild(createFollowButton(item));
      actions.appendChild(statusEl);
    });
  });

  societyNames.forEach(function (name) {
    var option = document.createElement('option');
    option.value = name;
    option.textContent = name;
    societySel.appendChild(option);
  });

  function selectedOptionText(select) {
    return select.options[select.selectedIndex].textContent;
  }

  function addChip(type, label) {
    var chip = document.createElement('button');
    chip.type = 'button';
    chip.className = 'filter-chip';
    chip.setAttribute('data-clear', type);
    chip.setAttribute('aria-label', '移除筛选：' + label);
    chip.textContent = label;
    chip.title = label;
    chips.appendChild(chip);
  }

  function updateActiveFilters() {
    var count = 0;
    chips.textContent = '';
    if (societySel.value) {
      addChip('society', societySel.value);
      count += 1;
    }
    if (regionSel && regionSel.value) {
      addChip('region', selectedOptionText(regionSel));
      count += 1;
    }
    if (timeSel.value) {
      addChip('time', selectedOptionText(timeSel));
      count += 1;
    }
    if (priceSel.value) {
      addChip('price', selectedOptionText(priceSel));
      count += 1;
    }
    if (levelSel && levelSel.value) {
      addChip('level', selectedOptionText(levelSel));
      count += 1;
    }
    if (kwInput.value.trim()) {
      addChip('keyword', '关键词：' + kwInput.value.trim());
      count += 1;
    }
    activeCount.textContent = String(count);
    activeCount.hidden = count === 0;
    clearKeyword.hidden = !kwInput.value;
    resetButton.hidden = count === 0 && status === 'all' && !followOnly;
  }

  /* 日程视图切回列表时，把卡片按 dataByGroup 记录的原始顺序放回各自分组；
     不依赖跨视图记忆的 nextRef 锚点（日程布局会让锚失效），顺序重放最稳 */
  function restoreList() {
    Object.keys(dataByGroup).forEach(function (groupName) {
      dataByGroup[groupName].forEach(function (item) {
        item.home.appendChild(item.el);
      });
    });
  }

  /* 日程按开始日分组；开始日已过但会还没结束的并入「今天」，不让过去的日期标题出现 */
  function schedKeyOf(item) {
    if (!item.start) return Infinity;
    return item.startKey < TODAY_KEY ? TODAY_KEY : item.startKey;
  }

  function buildSchedule() {
    scheduleEl.textContent = '';
    var pool = (status === 'past') ? [] : dataByGroup.upcoming.concat(dataByGroup.ongoing, dataByGroup.pending);
    var items = pool.filter(function (item) {
      if (item.el.hidden) return false;
      if (status === 'all') return true;
      /* 日程与列表按钮保持一致：按卡片当前所属分组过滤（item.home 即当前分组） */
      return item.home === groups[status];
    });
    items.sort(function (a, b) { return schedKeyOf(a) - schedKeyOf(b); });
    var shown = 0;
    var index = 0;
    while (index < items.length) {
      var key = schedKeyOf(items[index]);
      var end = index;
      var groupCount = 0;
      while (end < items.length && schedKeyOf(items[end]) === key) {
        groupCount += 1;
        end += 1;
      }
      var groupDiv = document.createElement('div');
      groupDiv.className = 'sched-group';
      var heading = document.createElement('h3');
      heading.className = 'sched-date';
      var label;
      if (key === Infinity) label = '日期待定';
      else if (key === TODAY_KEY) label = '今天';
      else label = dateLabel(items[index].start);
      /* 今天分组：有进行中的会议时加高亮，让“今天”在日程里保持醒目可见 */
      var hasOngoing = false;
      for (var j = index; j < end; j += 1) {
        if (schedKeyOf(items[j]) === TODAY_KEY && isOngoing(items[j].start, items[j].end, TODAY_KEY)) { hasOngoing = true; break; }
      }
      if (key === TODAY_KEY && hasOngoing) heading.classList.add('is-today');
      heading.appendChild(document.createTextNode(label));
      var countSpan = document.createElement('span');
      countSpan.className = 'sched-date-count';
      countSpan.textContent = groupCount + ' 场';
      heading.appendChild(countSpan);
      groupDiv.appendChild(heading);
      for (var i = index; i < end; i += 1) {
        groupDiv.appendChild(items[i].el);
        shown += 1;
      }
      scheduleEl.appendChild(groupDiv);
      index = end;
    }
    return shown;
  }

  function applyFilters() {
    refreshToday(); /* 每次重算筛选前，先按浏览器当前本地日期刷新召开状态与分组 */
    var society = societySel.value;
    var region = regionSel ? regionSel.value : '';
    var time = timeSel.value;
    var price = priceSel.value;
    var keyword = kwInput.value.trim().toLowerCase();
    var counts = { all: 0, ongoing: 0, upcoming: 0, pending: 0, past: 0 };

    Object.keys(groups).forEach(function (groupName) {
      var visible = 0;
      dataByGroup[groupName].forEach(function (item) {
        var matches = true;
        if (society && item.society !== society) matches = false;
        if (matches && region && item.region !== region) matches = false;
        if (matches && time && item.time !== time) matches = false;
        if (matches && price && item.price !== price) matches = false;
        if (matches && levelSel && levelSel.value && item.level !== levelSel.value) matches = false;
        if (matches && keyword) {
          var haystack = (item.name + ' ' + item.society + ' ' + item.place + ' ' + item.host).toLowerCase();
          if (haystack.indexOf(keyword) === -1) matches = false;
        }
        if (matches && followOnly && !isFollowed(item.name)) matches = false;
        item.el.hidden = !matches;
        if (matches) visible += 1;
      });
      counts[groupName] = visible;
      counts.all += visible;

      var number = groups[groupName].querySelector('.group-count .n');
      if (number) number.textContent = String(visible);
      groups[groupName].hidden = view === 'schedule' || visible === 0 || (status !== 'all' && status !== groupName);
    });

    buttons.forEach(function (button) {
      var filterName = button.getAttribute('data-filter');
      if (!filterName) return;
      var number = button.querySelector('.n');
      if (number) number.textContent = String(counts[filterName]);
      var active = filterName === status;
      button.classList.toggle('is-active', active);
      button.setAttribute('aria-pressed', active ? 'true' : 'false');
    });

    if (scheduleEl) scheduleEl.hidden = view !== 'schedule';
    var currentCount;
    if (view === 'schedule' && scheduleEl) {
      currentCount = buildSchedule();
    } else {
      restoreList();
      currentCount = counts[status];
    }
    summary.innerHTML = '<strong>' + currentCount + '</strong> 场会议';
    emptyState.hidden = currentCount !== 0;
    meetings.hidden = currentCount === 0;
    updateActiveFilters();
  }

  function setFollowOnly(on) {
    followOnly = on;
    if (followToggle) {
      followToggle.classList.toggle('is-active', on);
      followToggle.setAttribute('aria-pressed', on ? 'true' : 'false');
    }
  }

  function updateFollowUI() {
    if (followCount) followCount.textContent = String(follows.length);
    if (followOnly) applyFilters();
  }

  function resetFilters() {
    status = 'all';
    societySel.value = '';
    if (regionSel) regionSel.value = '';
    timeSel.value = '';
    priceSel.value = '';
    if (levelSel) levelSel.value = '';
    kwInput.value = '';
    setFollowOnly(false);
    applyFilters();
  }

  buttons.forEach(function (button) {
    button.addEventListener('click', function () {
      status = button.getAttribute('data-filter');
      applyFilters();
    });
  });

  societySel.addEventListener('change', applyFilters);
  if (regionSel) regionSel.addEventListener('change', applyFilters);
  timeSel.addEventListener('change', applyFilters);
  priceSel.addEventListener('change', applyFilters);
  if (levelSel) levelSel.addEventListener('change', applyFilters);
  kwInput.addEventListener('input', applyFilters);
  clearKeyword.addEventListener('click', function () {
    kwInput.value = '';
    applyFilters();
    kwInput.focus();
  });
  resetButton.addEventListener('click', resetFilters);
  emptyReset.addEventListener('click', resetFilters);

  if (followToggle) {
    followToggle.addEventListener('click', function () {
      setFollowOnly(!followOnly);
      applyFilters();
    });
  }

  viewButtons.forEach(function (button) {
    button.addEventListener('click', function () {
      var next = button.getAttribute('data-view');
      if (!next) return;
      view = next; /* 重复点击当前视图不做短路，交给 applyFilters 按当天重新计算 */
      viewButtons.forEach(function (other) {
        var active = other === button;
        other.classList.toggle('is-active', active);
        other.setAttribute('aria-pressed', active ? 'true' : 'false');
      });
      applyFilters();
    });
  });

  chips.addEventListener('click', function (event) {
    var button = event.target.closest('[data-clear]');
    if (!button) return;
    var type = button.getAttribute('data-clear');
    if (type === 'society') societySel.value = '';
    if (type === 'region' && regionSel) regionSel.value = '';
    if (type === 'time') timeSel.value = '';
    if (type === 'price') priceSel.value = '';
    if (type === 'level' && levelSel) levelSel.value = '';
    if (type === 'keyword') kwInput.value = '';
    applyFilters();
  });

  // 顶栏搜索按钮：点开才显示搜索输入框（filter-dock 顶部）
  var searchToggle = document.getElementById('search-toggle');
  var searchRow = document.getElementById('search-row');
  if (searchToggle && searchRow) {
    searchToggle.addEventListener('click', function () {
      var open = searchRow.hidden;
      searchRow.hidden = !open;
      searchToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      if (open) {
        var input = searchRow.querySelector('input');
        if (input) input.focus();
      }
    });
  }

  // 桌面直接展示进阶筛选；手机默认收起以保留会议扫描空间。
  var desktop = window.matchMedia('(min-width: 700px)');
  function syncFilterPanel(query) {
    filterPanel.open = query.matches;
  }
  syncFilterPanel(desktop);
  if (typeof desktop.addEventListener === 'function') desktop.addEventListener('change', syncFilterPanel);

  if (followCount) followCount.textContent = String(follows.length);
  applyFilters();
})();
