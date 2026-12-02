// ================================================================
// FlClash / mihomo 脚本：Google 全家桶分流
//
// 作用：
//   1. 新建一个策略组「Google」
//   2. 把 52 条 Google / Antigravity / CloudCode 规则插到规则最前面
//   3. 其它配置（端口 / DNS / TUN / 节点 / 原有规则）一律不动
//
// 特点：
//   · 不依赖任何远程规则集，换机场照样能用
//   · 规则置顶，不会被机场自带的 DIRECT / CN 规则抢先
//   · 机场已有同名组就复用，不重复创建
//   · 任何一步匹配不到就跳过，绝不会把配置搞坏
//
// 想改策略组名字：改下面 GROUP_NAME 一处即可（规则会自动跟着变）
// ================================================================

const GROUP_NAME = "Google";

// 是否自动按地区建 url-test 组（香港 / 日本 / 新加坡 …）
// 机场自己已经有地区组时会自动跳过同名组，不会重复
const BUILD_REGION_GROUPS = true;

// 地区组顺序（同时决定 Google 组里的排列顺序）
const REGIONS = [
  { name: "香港",   patterns: [/香港/i, /\bHK\b/i, /HKG/i, /Hong\s*Kong/i] },
  { name: "台湾",   patterns: [/台湾/i, /台灣/i, /\bTW\b/i, /TPE/i, /Taiwan/i] },
  { name: "日本",   patterns: [/日本/i, /\bJP\b/i, /NRT|HND|KIX|CTS/i, /Japan/i, /Tokyo|Osaka/i] },
  { name: "新加坡", patterns: [/新加坡/i, /\bSG\b/i, /SIN\b/i, /Singapore/i] },
  { name: "韩国",   patterns: [/韩国/i, /韓國/i, /\bKR\b/i, /ICN|GMP/i, /Korea/i, /Seoul/i] },
  { name: "美国",   patterns: [/美国/i, /\bUS\b/i, /\bUSA\b/i, /LAX|SFO|JFK|SJC|SEA/i, /United\s*States/i, /America/i] },
  { name: "加拿大", patterns: [/加拿大/i, /Canada/i, /Toronto|Vancouver/i] },
  { name: "英国",   patterns: [/英国/i, /\bUK\b/i, /United\s*Kingdom/i, /London/i] },
];

// ---------------------------------------------------------------
// 52 条规则（全部指向 GROUP_NAME）
// ---------------------------------------------------------------
const GOOGLE_RULES = [
  // 1. Antigravity / Gemini / CloudCode 核心域
  "DOMAIN,daily-cloudcode-pa.googleapis.com",
  "DOMAIN,cloudcode-pa.googleapis.com",
  "DOMAIN-SUFFIX,antigravity.google",
  "DOMAIN,antigravity-unleash.goog",
  "DOMAIN-SUFFIX,deepmind.com",
  "DOMAIN-SUFFIX,google.dev",
  "DOMAIN-SUFFIX,goog",

  // 2. 最容易漏走 DIRECT 的 .cn 与安全浏览域
  "DOMAIN,safebrowsing.googleapis.com",
  "DOMAIN-SUFFIX,services.googleapis.cn",
  "DOMAIN-SUFFIX,googleapis.cn",
  "DOMAIN-SUFFIX,gstatic.cn",
  "DOMAIN-SUFFIX,google.cn",
  "DOMAIN-SUFFIX,google.com.hk",

  // 3. Google 核心服务 / 账号 / Gmail / 地图 / API
  "DOMAIN-SUFFIX,google.com",
  "DOMAIN-SUFFIX,google",
  "DOMAIN-SUFFIX,googleapis.com",
  "DOMAIN-SUFFIX,gstatic.com",
  "DOMAIN-SUFFIX,googleusercontent.com",
  "DOMAIN-SUFFIX,gmail.com",
  "DOMAIN-SUFFIX,googlemail.com",
  "DOMAIN-SUFFIX,youtube.com",
  "DOMAIN-SUFFIX,youtu.be",
  "DOMAIN-SUFFIX,ytimg.com",
  "DOMAIN-SUFFIX,ggpht.com",
  "DOMAIN-SUFFIX,googlevideo.com",

  // 4. 配套基础设施 / 验证 / 下载 / 统计 / Android / Chrome
  "DOMAIN-SUFFIX,gvt1.com",
  "DOMAIN-SUFFIX,gvt2.com",
  "DOMAIN-SUFFIX,gvt3.com",
  "DOMAIN-SUFFIX,1e100.net",
  "DOMAIN-SUFFIX,g.co",
  "DOMAIN-SUFFIX,goo.gl",
  "DOMAIN-SUFFIX,withgoogle.com",
  "DOMAIN-SUFFIX,recaptcha.net",
  "DOMAIN-SUFFIX,android.com",
  "DOMAIN-SUFFIX,chrome.com",
  "DOMAIN-SUFFIX,chromium.org",
  "DOMAIN-SUFFIX,appspot.com",
  "DOMAIN-SUFFIX,firebaseio.com",
  "DOMAIN-SUFFIX,firebaseapp.com",
  "DOMAIN-SUFFIX,crashlytics.com",
  "DOMAIN-SUFFIX,google-analytics.com",
  "DOMAIN-SUFFIX,googletagmanager.com",
  "DOMAIN-SUFFIX,googletagservices.com",
  "DOMAIN-SUFFIX,googlesyndication.com",
  "DOMAIN-SUFFIX,googleadservices.com",
  "DOMAIN-SUFFIX,doubleclick.net",
  "DOMAIN-SUFFIX,app-measurement.com",
  "DOMAIN-SUFFIX,blogger.com",
  "DOMAIN-SUFFIX,blogspot.com",
  "DOMAIN-SUFFIX,web.dev",
  "DOMAIN-KEYWORD,google",
  "DOMAIN-KEYWORD,gmail",
];


// ================================================================
// 主体
// ================================================================

const main = (config) => {

  const proxies = Array.isArray(config["proxies"]) ? config["proxies"] : [];

  const groups = Array.isArray(config["proxy-groups"]) ? config["proxy-groups"] : [];

  const rules = Array.isArray(config["rules"]) ? config["rules"] : [];

  const nodeNames = proxies
    .filter((p) => p && p.name)
    .map((p) => p.name);

  const existingGroupNames = groups
    .map((g) => g && g.name)
    .filter(Boolean);


  // --------------------------------------------------------------
  // 1. 按地区建 url-test 组（跳过机场已有的同名组）
  // --------------------------------------------------------------

  const newRegionGroups = [];

  if (BUILD_REGION_GROUPS && nodeNames.length > 0) {

    REGIONS.forEach((region) => {

      // 机场已经有同名组 → 直接用，不重复建
      if (existingGroupNames.indexOf(region.name) !== -1) {
        return;
      }

      const nodes = nodeNames.filter((name) => {

        const text = String(name);

        // 命中本地区关键词
        const hit = region.patterns.some((re) => re.test(text));

        if (!hit) {
          return false;
        }

        // 排除同时命中别的地区的节点（比如 "香港-日本中转"）
        const otherHit = REGIONS.some((other) => {

          return (
            other.name !== region.name &&
            other.patterns.some((re) => re.test(text))
          );

        });

        return !otherHit;

      });

      if (nodes.length === 0) {
        return;
      }

      newRegionGroups.push({

        name: region.name,

        type: "url-test",

        proxies: nodes,

        url: "https://www.gstatic.com/generate_204",

        interval: 300,

        timeout: 5000,

        tolerance: 50,

        lazy: true,

        "max-failed-times": 3,

        "expected-status": 204,

      });

    });

  }


  // --------------------------------------------------------------
  // 2. 建 Google 组
  //    成员顺序：机场原有组 → 新建地区组 → DIRECT
  //    已有同名组则复用，不重复创建
  // --------------------------------------------------------------

  const hasGoogleGroup = existingGroupNames.indexOf(GROUP_NAME) !== -1;

  if (!hasGoogleGroup) {

    const members = [];

    // 机场原有的组（自动选择 / 故障转移 / 节点分组…）
    existingGroupNames.forEach((name) => {

      if (name !== GROUP_NAME) {
        members.push(name);
      }

    });

    // 新建的地区组
    newRegionGroups.forEach((g) => {
      members.push(g.name);
    });

    // 一个组都没有时，退化成直接列节点
    if (members.length === 0) {
      nodeNames.forEach((name) => members.push(name));
    }

    members.push("DIRECT");

    const googleGroup = {

      name: GROUP_NAME,

      type: "select",

      proxies: members,

    };

    // 放到最前面，面板里一眼能看到
    groups.unshift(googleGroup);

    newRegionGroups.forEach((g) => {
      groups.push(g);
    });

    config["proxy-groups"] = groups;

  }


  // --------------------------------------------------------------
  // 3. 规则置顶
  //    放在所有规则最前面，机场自带的 DIRECT / CN 规则抢不走
  // --------------------------------------------------------------

  const newRules = GOOGLE_RULES.map((rule) => {

    return rule + "," + GROUP_NAME;

  });

  // 去掉可能重复的旧规则（同一个域名已经指向 GROUP_NAME 的）
  const keptRules = rules.filter((rule) => {

    const text = String(rule);

    const idx = newRules.indexOf(text);

    return idx === -1;

  });

  config["rules"] = newRules.concat(keptRules);


  return config;

};
