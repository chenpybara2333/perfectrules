const main = (config) => {

  // ================================================================
  // FlClash / Mihomo Perfect-Rules v1.0
  //
  // Architecture:
  //
  //   Airport Subscription (仅保留节点 proxies，丢弃自带 proxy-groups)
  //          ↓
  //   Chain Proxy Groups (链式中转 / 链式出口，如启用)
  //          ↓
  //   Google Group (置顶)
  //          ↓
  //   Perfect-Rules Service Groups
  //          ↓
  //   Dynamic Region Groups
  //          ↓
  //   Domestic Direct / One-click Proxy
  //          ↓
  //   Remote Rule Providers
  //
  // 修改：
  //   1. 将 "Google" 策略组置顶到业务策略组最前面。
  //   2. 将 Google / Antigravity 显式规则置顶到 rules 最前面，全部走 "Google" 策略组。
  //   3. 删除订阅自带的 proxy-groups，仅保留本脚本生成的策略组。
  // ================================================================


  // ================================================================
  // 1. Basic configuration
  // ================================================================

  config["mixed-port"] = 7890;

  config["mode"] = "rule";

  config["unified-delay"] = true;

  config["tcp-concurrent"] = true;

  config["log-level"] = "error";

  // Disable IPv6 to prevent IPv4 / IPv6 exit mismatch.
  config["ipv6"] = false;

  config["allow-lan"] = false;

  config["find-process-mode"] = "strict";

  config["keep-alive-interval"] = 30;

  config["keep-alive-idle"] = 30;

  config["disable-keep-alive"] = false;


  // ================================================================
  // 2. Profile
  // ================================================================

  config["profile"] = {
    "store-selected": true,
    "store-fake-ip": true
  };


  // ================================================================
  // 3. DNS
  // ================================================================

  config["dns"] = {

    "enable": true,

    "prefer-h3": false,

    "ipv6": false,

    "enhanced-mode": "fake-ip",

    "fake-ip-range": "198.18.0.1/16",

    "fake-ip-filter": [
      "+.lan",
      "+.local",
      "+.localhost",
      "+.home.arpa",

      "time.*.com",
      "time.*.gov",
      "pool.ntp.org",

      "+.push.apple.com",

      "mesu.apple.com",
      "swscan.apple.com",

      "captive.apple.com",

      "connectivitycheck.gstatic.com",

      "connectivitycheck.android.com",

      "www.msftconnecttest.com",

      "www.msftncsi.com"
    ],

    "default-nameserver": [
      "223.5.5.5",
      "119.29.29.29"
    ],

    "nameserver": [
      "https://dns.alidns.com/dns-query",
      "https://doh.pub/dns-query"
    ],

    "nameserver-policy": {

      "geosite:cn": [
        "https://dns.alidns.com/dns-query",
        "https://doh.pub/dns-query"
      ],

      "geosite:private": [
        "https://dns.alidns.com/dns-query",
        "https://doh.pub/dns-query"
      ],

      "geolocation-!cn": [
        "https://cloudflare-dns.com/dns-query",
        "https://dns.google/dns-query"
      ]

    },

    "proxy-server-nameserver": [
      "https://dns.alidns.com/dns-query",
      "https://doh.pub/dns-query"
    ],

    "direct-nameserver": [
      "https://dns.alidns.com/dns-query",
      "https://doh.pub/dns-query"
    ],

    "fallback": [
      "https://cloudflare-dns.com/dns-query",
      "https://dns.google/dns-query"
    ],

    "fallback-filter": {

      "geoip": true,

      "geoip-code": "CN",

      "geosite": [
        "gfw"
      ],

      "domain": [
        "+.google.com",
        "+.googleapis.com",
        "+.googlevideo.com",
        "+.youtube.com",
        "+.github.com",
        "+.openai.com",
        "+.chatgpt.com",
        "+.anthropic.com",
        "+.claude.ai"
      ]

    }

  };


  // ================================================================
  // 4. TUN
  // ================================================================

  config["tun"] = {

    "enable": true,

    "device": "FlClash",

    "stack": "gvisor",

    "dns-hijack": [
      "0.0.0.0:53"
    ],

    "auto-route": true,

    "strict-route": false,

    "mtu": 1500,

    "auto-redirect": false,

    "disable-icmp-forwarding": true,

  };


  // ================================================================
  // 5. Sniffer
  // ================================================================

  config["sniffer"] = {

    "enable": true,

    "parse-pure-ip": true,

    "force-dns-mapping": true,

    "override-destination": true,

    "sniff": {

      "HTTP": {
        "ports": [
          80,
          "8080-8880"
        ]
      },

      "TLS": {
        "ports": [
          443,
          8443
        ]
      },

      "QUIC": {
        "ports": [
          443,
          8443
        ]
      }

    },

    "skip-domain": [
      "+.push.apple.com",
      "+.mijia.cloud"
    ]

  };


  // ================================================================
  // 6. NTP
  // ================================================================

  config["ntp"] = {

    "enable": true,

    "write-to-system": false,

    "server": "time.apple.com",

    "port": 123,

    "interval": 30

  };


  // ================================================================
  // 7. Original airport proxies
  // ================================================================

  const originalProxies = Array.isArray(config["proxies"])
    ? config["proxies"]
    : [];

  const proxyNames = [];

  originalProxies.forEach((proxy) => {

    if (proxy && proxy.name) {
      proxyNames.push(proxy.name);
    }

  });


  // ================================================================
  // 8. Perfect-Rules icon CDN
  // ================================================================

  const iconBaseURL =
    "https://cdn.jsdelivr.net/gh/n0de-sudo/Perfect-Rules@main/Clash/icons/";


  const groupIcons = {

    "一键代理": "Proxy.png",

    "国内直连": "China.png",

    "AI": "AI.png",

    "YouTube": "YouTube.png",

    "Google": "Google.png",

    "GitHub": "GitHub.png",

    "网络检测": "Network-test.png",

    "Netflix": "Netflix.png",

    "Spotify": "Spotify.png",

    "Steam": "Steam.png",

    "Telegram": "Telegram.png",

    "TikTok": "TikTok.png",

    "Apple": "Apple.png",

    "Microsoft": "Microsoft.png",

    "香港": "Hong_Kong.png",

    "台湾": "Taiwan.png",

    "日本": "Japan.png",

    "新加坡": "Singapore.png",

    "韩国": "Korea.png",

    "美国": "United_States.png",

    "加拿大": "Other.png",

    "英国": "Other.png",

    "其他地区": "Other.png"

  };


  function getGroupIcon(name) {

    if (!groupIcons[name]) {
      return undefined;
    }

    return iconBaseURL + groupIcons[name];

  }


  // ================================================================
  // 9. Remote Rule Provider base URL
  // ================================================================

  const ruleBaseURL =
    "https://cdn.jsdelivr.net/gh/n0de-sudo/Perfect-Rules@main/Clash/rules/";


  // ================================================================
  // 10. Rule Provider factory
  // ================================================================

  function createRuleProvider(filename) {

    return {

      "type": "http",

      "behavior": "classical",

      "format": "yaml",

      "url": ruleBaseURL + filename,

      "path": "./rules/" + filename,

      "interval": 86400

    };

  }


  // ================================================================
  // 11. Remote Rule Providers
  // ================================================================

  config["rule-providers"] = {

    "AI":
      createRuleProvider("ai.yaml"),

    "YouTube":
      createRuleProvider("youtube.yaml"),

    "Google":
      createRuleProvider("google.yaml"),

    "GitHub":
      createRuleProvider("github.yaml"),

    "Netflix":
      createRuleProvider("netflix.yaml"),

    "Spotify":
      createRuleProvider("spotify.yaml"),

    "Steam":
      createRuleProvider("steam.yaml"),

    "Telegram":
      createRuleProvider("telegram.yaml"),

    "TikTok":
      createRuleProvider("tiktok.yaml"),

    "Apple":
      createRuleProvider("apple.yaml"),

    "Microsoft":
      createRuleProvider("microsoft.yaml"),

    "NetworkTest":
      createRuleProvider("network-test.yaml")

  };


  // ================================================================
  // 12. Region detection
  // ================================================================

  const regionPatterns = {

    "香港": [

      /香港/i,
      /\bHK\b/i,
      /HKG/i,
      /Hong\s*Kong/i,
      /HongKong/i

    ],


    "台湾": [

      /台湾/i,
      /台灣/i,
      /\bTW\b/i,
      /TPE/i,
      /KHH/i,
      /TSA/i,
      /Taiwan/i,
      /Taipei/i

    ],


    "日本": [

      /日本/i,
      /\bJP\b/i,
      /NRT/i,
      /HND/i,
      /KIX/i,
      /CTS/i,
      /FUK/i,
      /Japan/i,
      /Tokyo/i,
      /Osaka/i

    ],


    "新加坡": [

      /新加坡/i,
      /\bSG\b/i,
      /SIN/i,
      /XSP/i,
      /Singapore/i

    ],


    "韩国": [

      /韩国/i,
      /韓國/i,
      /\bKR\b/i,
      /ICN/i,
      /GMP/i,
      /PUS/i,
      /Korea/i,
      /Seoul/i

    ],


    "美国": [

      /美国/i,
      /\bUS\b/i,
      /\bUSA\b/i,
      /LAX/i,
      /SFO/i,
      /JFK/i,
      /SJC/i,
      /United\s*States/i,
      /America/i,
      /Los\s*Angeles/i,
      /San\s*Jose/i,
      /New\s*York/i

    ],


    "加拿大": [

      /加拿大/i,
      /Canada/i,
      /Toronto/i,
      /Vancouver/i,
      /Montreal/i

    ],


    "英国": [

      /英国/i,
      /UK/i,
      /United\s*Kingdom/i,
      /England/i,
      /London/i,
      /Manchester/i

    ]

  };


  function detectRegion(proxyName) {

    for (const region in regionPatterns) {

      if (
        !Object.prototype.hasOwnProperty.call(
          regionPatterns,
          region
        )
      ) {
        continue;
      }


      const patterns =
        regionPatterns[region];


      for (let i = 0; i < patterns.length; i++) {

        if (patterns[i].test(proxyName)) {
          return region;
        }

      }

    }


    return "其他地区";

  }


  // ================================================================
  // 13. Build region node lists
  // ================================================================

  const regionNodes = {

    "香港": [],

    "台湾": [],

    "日本": [],

    "新加坡": [],

    "韩国": [],

    "美国": [],

    "加拿大": [],

    "英国": [],

    "其他地区": []

  };


  originalProxies.forEach((proxy) => {

    if (!proxy || !proxy.name) {
      return;
    }


    const region =
      detectRegion(String(proxy.name));


    regionNodes[region].push(
      proxy.name
    );

  });


  // ================================================================
  // 14. Region order
  // ================================================================

  const regionOrder = [

    "香港",

    "台湾",

    "日本",

    "新加坡",

    "韩国",

    "美国",

    "加拿大",

    "英国",

    "其他地区"

  ];


  // ================================================================
  // 15. Create region URL-Test groups
  // ================================================================

  const regionGroups = [];


  regionOrder.forEach((region) => {

    const nodes =
      regionNodes[region];


    if (
      !nodes ||
      nodes.length === 0
    ) {
      return;
    }


    const group = {

      "name": region,

      "type": "url-test",

      "proxies": nodes,

      "url":
        "https://www.gstatic.com/generate_204",

      "interval": 300,

      "timeout": 5000,

      "tolerance": 50,

      "lazy": true,

      "max-failed-times": 3,

      "expected-status": 204

    };


    const icon =
      getGroupIcon(region);


    if (icon) {
      group["icon"] = icon;
    }


    regionGroups.push(group);

  });


  const availableRegions =
    regionGroups.map((group) => {

      return group.name;

    });


  // ================================================================
  // 16. Domestic Direct
  // ================================================================

  const domesticDirectGroup = {

    "name": "国内直连",

    "type": "select",

    "proxies": [
      "DIRECT"
    ]

  };


  const domesticIcon =
    getGroupIcon("国内直连");


  if (domesticIcon) {

    domesticDirectGroup["icon"] =
      domesticIcon;

  }


  // ================================================================
  // 17. One-click Proxy
  // ================================================================

  const mainSelector = {

    "name": "一键代理",

    "type": "select",

    "proxies":
      availableRegions.concat([
        "国内直连"
      ])

  };


  const mainIcon =
    getGroupIcon("一键代理");


  if (mainIcon) {

    mainSelector["icon"] =
      mainIcon;

  }


  // ================================================================
  // 18. Service groups
  // ================================================================

  function createBusinessGroup(name) {

    const group = {

      "name": name,

      "type": "select",

      "proxies":
        availableRegions.concat([
          "国内直连"
        ])

    };


    const icon =
      getGroupIcon(name);


    if (icon) {
      group["icon"] = icon;
    }


    return group;

  }


  // 置顶的 Google 策略组
  const googleGroup = createBusinessGroup("Google");


  const businessGroups = [

    createBusinessGroup("AI"),

    createBusinessGroup("YouTube"),

    createBusinessGroup("GitHub"),

    createBusinessGroup("Netflix"),

    createBusinessGroup("Spotify"),

    createBusinessGroup("Steam"),

    createBusinessGroup("Telegram"),

    createBusinessGroup("TikTok"),

    createBusinessGroup("Apple"),

    createBusinessGroup("Microsoft"),

    createBusinessGroup("网络检测")

  ];


  // ================================================================
  // 19. Final proxy-group architecture
  //
  //   Google（最前面的业务策略组）
  //          ↓
  //   Perfect-Rules service groups
  //          ↓
  //   Perfect-Rules region groups
  //          ↓
  //   Domestic Direct
  //          ↓
  //   One-click Proxy
  //
  // ================================================================

  config["proxy-groups"] =

    [googleGroup]

      .concat(businessGroups)

      .concat(regionGroups)

      .concat([

        domesticDirectGroup,

        mainSelector

      ]);


  // ================================================================
  // 20. Routing rules
  //
  // Rule order:
  //
  // Google（显式规则置顶）
  // Private / LAN
  // NetworkTest
  // AI
  // YouTube
  // Google（rule-provider 兜底）
  // GitHub
  // Netflix
  // Spotify
  // Steam
  // Telegram
  // TikTok
  // Apple
  // Microsoft
  // Private
  // China
  // MATCH
  //
  // ================================================================

  config["rules"] = [

    // --------------------------------------------------------------
    // Google / Antigravity 显式规则（最高优先级）—— 全部走 Google 组
    // --------------------------------------------------------------

    // 1. Antigravity / Gemini / CloudCode 核心域
    "DOMAIN,daily-cloudcode-pa.googleapis.com,Google",
    "DOMAIN,cloudcode-pa.googleapis.com,Google",
    "DOMAIN-SUFFIX,antigravity.google,Google",
    "DOMAIN,antigravity-unleash.goog,Google",
    "DOMAIN-SUFFIX,deepmind.com,Google",
    "DOMAIN-SUFFIX,google.dev,Google",
    "DOMAIN-SUFFIX,goog,Google",

    // 2. 最容易漏走 DIRECT 的 .cn 与安全浏览域
    "DOMAIN,safebrowsing.googleapis.com,Google",
    "DOMAIN-SUFFIX,services.googleapis.cn,Google",
    "DOMAIN-SUFFIX,googleapis.cn,Google",
    "DOMAIN-SUFFIX,gstatic.cn,Google",
    "DOMAIN-SUFFIX,google.cn,Google",
    "DOMAIN-SUFFIX,google.com.hk,Google",

    // 3. Google 核心服务 / 账号 / Gmail / 地图 / API
    "DOMAIN-SUFFIX,google.com,Google",
    "DOMAIN-SUFFIX,google,Google",
    "DOMAIN-SUFFIX,googleapis.com,Google",
    "DOMAIN-SUFFIX,gstatic.com,Google",
    "DOMAIN-SUFFIX,googleusercontent.com,Google",
    "DOMAIN-SUFFIX,gmail.com,Google",
    "DOMAIN-SUFFIX,googlemail.com,Google",
    "DOMAIN-SUFFIX,youtu.be,Google",
    "DOMAIN-SUFFIX,ytimg.com,Google",
    "DOMAIN-SUFFIX,ggpht.com,Google",
    "DOMAIN-SUFFIX,googlevideo.com,Google",

    // 4. 配套基础设施 / 验证 / 下载 / 统计 / Android / Chrome
    "DOMAIN-SUFFIX,gvt1.com,Google",
    "DOMAIN-SUFFIX,gvt2.com,Google",
    "DOMAIN-SUFFIX,gvt3.com,Google",
    "DOMAIN-SUFFIX,1e100.net,Google",
    "DOMAIN-SUFFIX,g.co,Google",
    "DOMAIN-SUFFIX,goo.gl,Google",
    "DOMAIN-SUFFIX,withgoogle.com,Google",
    "DOMAIN-SUFFIX,recaptcha.net,Google",
    "DOMAIN-SUFFIX,android.com,Google",
    "DOMAIN-SUFFIX,chrome.com,Google",
    "DOMAIN-SUFFIX,chromium.org,Google",
    "DOMAIN-SUFFIX,appspot.com,Google",
    "DOMAIN-SUFFIX,firebaseio.com,Google",
    "DOMAIN-SUFFIX,firebaseapp.com,Google",
    "DOMAIN-SUFFIX,crashlytics.com,Google",
    "DOMAIN-SUFFIX,google-analytics.com,Google",
    "DOMAIN-SUFFIX,googletagmanager.com,Google",
    "DOMAIN-SUFFIX,googletagservices.com,Google",
    "DOMAIN-SUFFIX,googlesyndication.com,Google",
    "DOMAIN-SUFFIX,googleadservices.com,Google",
    "DOMAIN-SUFFIX,doubleclick.net,Google",
    "DOMAIN-SUFFIX,app-measurement.com,Google",
    "DOMAIN-SUFFIX,blogger.com,Google",
    "DOMAIN-SUFFIX,blogspot.com,Google",
    "DOMAIN-SUFFIX,web.dev,Google",
    "DOMAIN-KEYWORD,google,Google",
    "DOMAIN-KEYWORD,gmail,Google",


    // --------------------------------------------------------------
    // Private / LAN
    // --------------------------------------------------------------

    "DOMAIN-SUFFIX,lan,DIRECT",

    "DOMAIN-SUFFIX,local,DIRECT",

    "DOMAIN-SUFFIX,localhost,DIRECT",

    "IP-CIDR,127.0.0.0/8,DIRECT,no-resolve",

    "IP-CIDR,10.0.0.0/8,DIRECT,no-resolve",

    "IP-CIDR,172.16.0.0/12,DIRECT,no-resolve",

    "IP-CIDR,192.168.0.0/16,DIRECT,no-resolve",


    // --------------------------------------------------------------
    // Network Test
    // --------------------------------------------------------------

    "RULE-SET,NetworkTest,网络检测",


    // --------------------------------------------------------------
    // AI
    // --------------------------------------------------------------

    "RULE-SET,AI,AI",


    // --------------------------------------------------------------
    // YouTube
    // --------------------------------------------------------------

    "RULE-SET,YouTube,YouTube",


    // --------------------------------------------------------------
    // Google（rule-provider 兜底）
    // --------------------------------------------------------------

    "RULE-SET,Google,Google",


    // --------------------------------------------------------------
    // GitHub
    // --------------------------------------------------------------

    "RULE-SET,GitHub,GitHub",


    // --------------------------------------------------------------
    // Netflix
    // --------------------------------------------------------------

    "RULE-SET,Netflix,Netflix",


    // --------------------------------------------------------------
    // Spotify
    // --------------------------------------------------------------

    "RULE-SET,Spotify,Spotify",


    // --------------------------------------------------------------
    // Steam
    // --------------------------------------------------------------

    "RULE-SET,Steam,Steam",


    // --------------------------------------------------------------
    // Telegram
    // --------------------------------------------------------------

    "RULE-SET,Telegram,Telegram",


    // --------------------------------------------------------------
    // TikTok
    // --------------------------------------------------------------

    "RULE-SET,TikTok,TikTok",


    // --------------------------------------------------------------
    // Apple
    // --------------------------------------------------------------

    "RULE-SET,Apple,Apple",


    // --------------------------------------------------------------
    // Microsoft
    // --------------------------------------------------------------

    "RULE-SET,Microsoft,Microsoft",


    // --------------------------------------------------------------
    // Private
    // --------------------------------------------------------------

    "GEOSITE,private,国内直连",

    "GEOIP,private,国内直连,no-resolve",


    // --------------------------------------------------------------
    // China
    // --------------------------------------------------------------

    "GEOSITE,cn,国内直连",

    "GEOIP,cn,国内直连,no-resolve",


    // --------------------------------------------------------------
    // Final
    // --------------------------------------------------------------

    "MATCH,一键代理"

  ];


  // ================================================================
  // 21. 链式代理：海外落地（dialer-proxy）
  //
  //   本机 ──→ 机场节点(中转，可随时换) ──→ 落地节点 ──→ 目标网站
  //
  //   落地可以是：买的 http/socks5 代理、自己的 ss 服务器、家宽
  //   写进脚本 → 机场更新订阅也冲不掉，换机场照样生效
  //
  //   mihomo 两条硬约束：
  //     · dialer-proxy 只能写在「节点」上，写在策略组上不生效
  //     · relay 组已被移除（v1.19.17 起加载直接报错）
  // ================================================================

  const CHAIN = {

    enable: true,

    // 中转组：各地区组 + DIRECT，面板里随时换
    transitGroup: "链式中转",

    // 出口组：在下面这些落地之间切换
    exitGroup: "链式出口",

    // 把「链式出口」挂进这些业务组，方便直接用
    exposeTo: [
      "Google", "AI", "YouTube", "GitHub", "Netflix", "Spotify",
      "Steam", "Telegram", "TikTok", "Apple", "Microsoft", "一键代理"
    ],

    // ------------------------------------------------------------
    // 落地节点，可以写多个，面板里随便切
    //   type: http / socks5 / ss / vmess / trojan / hysteria2
    //   http/socks5 用 username + password
    //   ss 用 cipher + password
    // ------------------------------------------------------------
    landings: [

      {
        enable: true,
        name: "落地-东京机房",
        type: "http",
        server: "82.24.43.186",
        port: 6393,
        params: {
          username: "zkqmxcjn",
          password: "mi7u18pn7tav"
        }
      },

      {
        enable: false,              // 家宽搭好后把这里改成 true
        name: "落地-家宽",
        type: "ss",
        server: "home.example.com",
        port: 8388,
        params: {
          cipher: "aes-128-gcm",
          password: "CHANGE_ME",
          udp: true
        }
      }

    ]

  };


  if (CHAIN.enable) {

    const existingProxyNames = (config["proxies"] || []).map((p) => p && p.name);

    // 只处理启用且还没被加过的落地
    const activeLandings = CHAIN.landings.filter((l) => {

      return l && l.enable && existingProxyNames.indexOf(l.name) === -1;

    });

    if (activeLandings.length > 0) {

      // ------------------------------------------------------------
      // 1) 中转组（仅使用本脚本生成的地区组 + DIRECT）
      // ------------------------------------------------------------

      const transitMembers = [];

      availableRegions.forEach((region) => {

        if (transitMembers.indexOf(region) === -1) {
          transitMembers.push(region);
        }

      });

      if (transitMembers.length === 0) {

        proxyNames.forEach((n) => transitMembers.push(n));

      }

      transitMembers.push("DIRECT");

      const transitGroup = {

        name: CHAIN.transitGroup,

        type: "select",

        proxies: transitMembers

      };


      // ------------------------------------------------------------
      // 2) 每个落地建两个节点：走链式 + 直连对照
      // ------------------------------------------------------------

      const newProxies = [];

      const chainNames = [];

      const directNames = [];

      activeLandings.forEach((landing) => {

        const base = Object.assign({}, landing.params, {

          type: landing.type,

          server: landing.server,

          port: landing.port

        });

        const chainNode = Object.assign({}, base, {

          name: landing.name,

          "dialer-proxy": CHAIN.transitGroup

        });

        const directNode = Object.assign({}, base, {

          name: landing.name + "(直连)"

        });

        newProxies.push(chainNode, directNode);

        chainNames.push(chainNode.name);

        directNames.push(directNode.name);

      });

      config["proxies"] = (config["proxies"] || []).concat(newProxies);


      // ------------------------------------------------------------
      // 3) 出口组：链式节点在前，直连对照在后
      // ------------------------------------------------------------

      const exitGroup = {

        name: CHAIN.exitGroup,

        type: "select",

        proxies: chainNames.concat(directNames)

      };


      // ------------------------------------------------------------
      // 4) 两个组放最前面
      // ------------------------------------------------------------

      config["proxy-groups"] =
        [transitGroup, exitGroup].concat(config["proxy-groups"] || []);


      // ------------------------------------------------------------
      // 5) 业务组挂上「链式出口」
      // ------------------------------------------------------------

      (config["proxy-groups"] || []).forEach((g) => {

        if (!g || !g.name || CHAIN.exposeTo.indexOf(g.name) === -1) {
          return;
        }

        if (!Array.isArray(g.proxies)) {
          return;
        }

        if (g.proxies.indexOf(CHAIN.exitGroup) === -1) {

          g.proxies = g.proxies.concat([CHAIN.exitGroup]);

        }

      });


      // ------------------------------------------------------------
      // 6) 落地域名加进 fake-ip 白名单
      //    fake-ip 模式下代理服务器域名若解析成 198.18.x.x，拨号必失败
      // ------------------------------------------------------------

      if (config["dns"] && Array.isArray(config["dns"]["fake-ip-filter"])) {

        activeLandings.forEach((landing) => {

          const s = String(landing.server);

          if (
            !/^\d+\.\d+\.\d+\.\d+$/.test(s) &&
            config["dns"]["fake-ip-filter"].indexOf(s) === -1
          ) {

            config["dns"]["fake-ip-filter"].push(s);

          }

        });

      }

    }

  }


  // ================================================================
  // 22. Return generated config
  // ================================================================

  return config;

};
