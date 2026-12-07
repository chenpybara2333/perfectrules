const main = (config) => {

  // ================================================================
  // FlClash / Mihomo 白名单模式 + 精简链式代理 + 多端口独立出口 + 防 DNS 泄漏配置
  //
  // 端口说明：
  //   - 7890（主端口）：按白名单规则分流（Google / 内地直连 / 其余走链式出口）
  //   - 7891 ~ 7895（5 个独立出口端口，支持 HTTP / SOCKS5）：
  //     直接绑定各自策略组，绕过分流规则，实现不同端口对应不同出口节点
  //
  // 策略组结构：
  //   1. Google（置顶） -> 链式出口 / 落地节点 / 链式中转 / DIRECT
  //   2. 链式中转       -> 全部机场节点 + DIRECT
  //   3. 链式出口       -> 落地节点(走链式) / 链式中转(跳过落地) / 落地节点(直连对照)
  //   4~8. 端口-7891 ~ 端口-7895 -> 各自独立出口（可选落地 / 订阅节点 / 链式 / DIRECT）
  // ================================================================


  // ================================================================
  // 1. Basic configuration
  // ================================================================

  config["mixed-port"] = 7890;
  config["mode"] = "rule";
  config["unified-delay"] = true;
  config["tcp-concurrent"] = true;
  config["log-level"] = "error";

  // Disable IPv6 to prevent IPv4 / IPv6 exit mismatch & IPv6 DNS leak.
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
  // 3. DNS（防泄漏：默认海外 DoH 走代理，仅内地名单与节点域名直连国内 DoH）
  // ================================================================

  config["dns"] = {
    "enable": true,
    "prefer-h3": false,
    "ipv6": false,
    "use-hosts": false,
    "use-system-hosts": false,
    "respect-rules": true,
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
    // 解析机场节点域名专用（直连，防止 respect-rules 死循环）
    "proxy-server-nameserver": [
      "https://223.5.5.5/dns-query#DIRECT",
      "https://1.12.12.12/dns-query#DIRECT"
    ],
    // 命中 DIRECT 规则的内地网站专用
    "direct-nameserver": [
      "https://223.5.5.5/dns-query#DIRECT",
      "https://1.12.12.12/dns-query#DIRECT"
    ],
    // 默认 DNS：纯净海外 DoH（遵循 rules -> 自动走 MATCH 链式出口，绝不漏给国内 DNS）
    "nameserver": [
      "https://1.1.1.1/dns-query",
      "https://8.8.8.8/dns-query"
    ],
    // 仅内地白名单 & 局域网走国内 DoH
    "nameserver-policy": {
      "geosite:cn": [
        "https://223.5.5.5/dns-query#DIRECT",
        "https://1.12.12.12/dns-query#DIRECT"
      ],
      "rule-set:ChinaDirect": [
        "https://223.5.5.5/dns-query#DIRECT",
        "https://1.12.12.12/dns-query#DIRECT"
      ],
      "geosite:private": [
        "https://223.5.5.5/dns-query#DIRECT",
        "https://1.12.12.12/dns-query#DIRECT"
      ]
    }
  };


  // ================================================================
  // 4. TUN（严格路由 + 全端口 53 劫持，堵死 Windows 多网卡运营商 DNS 泄漏）
  // ================================================================

  config["tun"] = {
    "enable": true,
    "device": "FlClash",
    "stack": "gvisor",
    "dns-hijack": [
      "any:53",
      "tcp://any:53"
    ],
    "auto-route": true,
    "auto-detect-interface": true,
    "strict-route": true,
    "mtu": 1500,
    "auto-redirect": false,
    "disable-icmp-forwarding": true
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
        "ports": [80, "8080-8880"]
      },
      "TLS": {
        "ports": [443, 8443]
      },
      "QUIC": {
        "ports": [443, 8443]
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
  // 7. 链式代理配置（海外落地 dialer-proxy）
  //
  //   本机 ──→ 机场节点(链式中转) ──→ 落地节点(链式出口) ──→ 目标网站
  // ================================================================

  const CHAIN = {
    enable: true,
    transitGroup: "链式中转",
    exitGroup: "链式出口",

    // 落地节点，可以写多个，面板里随便切，也可在下方 PORT_EXITS 中分别绑定到不同端口
    //   type: http / socks5 / ss / vmess / trojan / hysteria2
    //   http/socks5 用 username + password
    //   ss 用 cipher + password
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


  // ================================================================
  // 8. 多端口独立出口配置（新增 5 个 mixed 端口，同时支持 HTTP / SOCKS5）
  //
  //   - name: 面板中显示的策略组名称
  //   - port: 本地监听端口（不要与 7890 或其他服务冲突）
  //   - defaultProxy: 可选，填落地节点名 / 订阅节点名 / "链式出口" / "链式中转" / "DIRECT"
  //                   留空或节点不存在时自动回退默认顺序，也可直接在 FlClash 面板里手动切
  //   - udp: 默认 false（兼容 HTTP 落地并避免浏览器 QUIC 超时）；
  //          若该端口使用支持 UDP 的落地/机场节点，可按需改为 true
  // ================================================================

  const PORT_EXITS = [
    { name: "端口-7891", port: 7891, defaultProxy: "落地-东京机房", udp: false },
    { name: "端口-7892", port: 7892, defaultProxy: "",              udp: false },
    { name: "端口-7893", port: 7893, defaultProxy: "",              udp: false },
    { name: "端口-7894", port: 7894, defaultProxy: "",              udp: false },
    { name: "端口-7895", port: 7895, defaultProxy: "",              udp: false }
  ];

  const uniqueList = (list) => {
    const result = [];
    list.forEach((item) => {
      if (item && result.indexOf(item) === -1) {
        result.push(item);
      }
    });
    return result;
  };


  // ================================================================
  // 9. 收集订阅原始节点（全部进入「链式中转」，排除落地节点防循环）
  // ================================================================

  const originalProxies = Array.isArray(config["proxies"])
    ? config["proxies"]
    : [];

  const landingReservedNames = [];
  CHAIN.landings.forEach((l) => {
    if (l && l.name) {
      landingReservedNames.push(l.name, l.name + "(直连)");
    }
  });

  const proxyNames = [];
  originalProxies.forEach((proxy) => {
    if (
      proxy &&
      proxy.name &&
      landingReservedNames.indexOf(proxy.name) === -1 &&
      proxyNames.indexOf(proxy.name) === -1
    ) {
      proxyNames.push(proxy.name);
    }
  });


  // ================================================================
  // 10. 注入落地节点（链式 + 直连对照）并加 fake-ip 白名单
  // ================================================================

  const chainNames = [];
  const directNames = [];

  if (CHAIN.enable) {
    const existingProxyNames = originalProxies.map((p) => p && p.name);
    const activeLandings = CHAIN.landings.filter((l) => {
      return l && l.enable && existingProxyNames.indexOf(l.name) === -1;
    });

    if (activeLandings.length > 0) {
      const newProxies = [];

      activeLandings.forEach((landing) => {
        const base = Object.assign({}, landing.params, {
          type: landing.type,
          server: landing.server,
          port: landing.port
        });

        const chainNode = Object.assign({}, base, {
          name: landing.name,
          "dialer-proxy": landing.dialerProxy || CHAIN.transitGroup
        });

        const directNode = Object.assign({}, base, {
          name: landing.name + "(直连)"
        });

        newProxies.push(chainNode, directNode);
        chainNames.push(chainNode.name);
        directNames.push(directNode.name);
      });

      config["proxies"] = originalProxies.concat(newProxies);

      // 落地域名加进 fake-ip 白名单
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
  // 11. 构建最终策略组：Google / 链式中转 / 链式出口 + 5 个独立端口组
  // ================================================================

  const googleGroup = {
    "name": "Google",
    "type": "select",
    "proxies": uniqueList(
      [CHAIN.exitGroup]
        .concat(chainNames)
        .concat([CHAIN.transitGroup, "DIRECT"])
    ),
    "icon": "https://cdn.jsdelivr.net/gh/n0de-sudo/Perfect-Rules@main/Clash/icons/Google.png"
  };

  const transitGroup = {
    "name": CHAIN.transitGroup,
    "type": "select",
    "proxies": uniqueList(proxyNames.concat(["DIRECT"]))
  };

  // 在「链式出口」中选「链式中转」，即可跳过落地出口IP，直接让国外流量走中转IP
  const exitGroup = {
    "name": CHAIN.exitGroup,
    "type": "select",
    "proxies": uniqueList(
      chainNames
        .concat([CHAIN.transitGroup])
        .concat(directNames)
    )
  };

  // 每个独立端口可选的出口候选列表（落地链式 > 链式出口/中转 > 落地直连 > 订阅节点 > DIRECT）
  const portCandidates = uniqueList(
    chainNames
      .concat([CHAIN.exitGroup, CHAIN.transitGroup])
      .concat(directNames)
      .concat(proxyNames)
      .concat(["DIRECT"])
  );

  const portGroups = PORT_EXITS.map((item) => {
    const preferred =
      item.defaultProxy && portCandidates.indexOf(item.defaultProxy) !== -1
        ? [item.defaultProxy]
        : [];
    return {
      "name": item.name,
      "type": "select",
      "proxies": uniqueList(preferred.concat(portCandidates))
    };
  });

  config["proxy-groups"] = [
    googleGroup,
    transitGroup,
    exitGroup
  ].concat(portGroups);


  // ================================================================
  // 12. 注入多端口监听器（Listeners）
  //     直接绑定 proxy 到对应策略组，该端口所有流量强制走对应出口，不经过 rules
  // ================================================================

  const listenAddr = config["allow-lan"] ? "0.0.0.0" : "127.0.0.1";

  config["listeners"] = PORT_EXITS.map((item) => ({
    "name": "mixed-" + item.port,
    "type": "mixed",
    "port": item.port,
    "listen": listenAddr,
    "proxy": item.name,
    "udp": Boolean(item.udp)
  }));


  // ================================================================
  // 13. Remote Rule Providers（Google + 内地直连白名单）
  // ================================================================

  config["rule-providers"] = {
    "Google": {
      "type": "http",
      "behavior": "classical",
      "format": "yaml",
      "url": "https://cdn.jsdelivr.net/gh/n0de-sudo/Perfect-Rules@main/Clash/rules/google.yaml",
      "path": "./rules/google.yaml",
      "interval": 86400
    },
    // 中国大陆直连域名白名单（Loyalsoldier 每日自动更新）
    "ChinaDirect": {
      "type": "http",
      "behavior": "domain",
      "format": "yaml",
      "url": "https://cdn.jsdelivr.net/gh/Loyalsoldier/clash-rules@release/direct.txt",
      "path": "./rules/china-direct.yaml",
      "interval": 86400
    },
    // 中国大陆 IP 段（仅用于纯 IP 直连）
    "ChinaIP": {
      "type": "http",
      "behavior": "ipcidr",
      "format": "yaml",
      "url": "https://cdn.jsdelivr.net/gh/Loyalsoldier/clash-rules@release/cncidr.txt",
      "path": "./rules/china-ip.yaml",
      "interval": 86400
    }
  };


  // ================================================================
  // 14. 自定义补充名单（按需填写域名后缀即可）
  // ================================================================

  // 如果某个网站在内地白名单里，但你想强制走代理，填到这里：
  const EXTRA_PROXY_DOMAINS = [
    // "example.com"
  ];

  // 如果某个冷门国内网站不在名单里，你想手动补充直连，填到这里：
  const EXTRA_DIRECT_DOMAINS = [
    // "my-local-site.com"
  ];

  const customProxyRules = EXTRA_PROXY_DOMAINS.map(
    (d) => "DOMAIN-SUFFIX," + d + "," + CHAIN.exitGroup
  );
  const customDirectRules = EXTRA_DIRECT_DOMAINS.map(
    (d) => "DOMAIN-SUFFIX," + d + ",DIRECT"
  );


  // ================================================================
  // 15. Routing rules（白名单模式：内地直连，其余全部走代理）
  // ================================================================

  config["rules"] = []
    .concat([

      // --------------------------------------------------------------
      // 0) Private / LAN 局域网直连（最先放行）
      // --------------------------------------------------------------
      "DOMAIN-SUFFIX,lan,DIRECT",
      "DOMAIN-SUFFIX,local,DIRECT",
      "DOMAIN-SUFFIX,localhost,DIRECT",
      "IP-CIDR,127.0.0.0/8,DIRECT,no-resolve",
      "IP-CIDR,10.0.0.0/8,DIRECT,no-resolve",
      "IP-CIDR,172.16.0.0/12,DIRECT,no-resolve",
      "IP-CIDR,192.168.0.0/16,DIRECT,no-resolve",
      "GEOSITE,private,DIRECT",
      "GEOIP,private,DIRECT,no-resolve",

      // 拒绝外部 QUIC (UDP 443)，强制回退 TCP，兼容 HTTP 落地并防止浏览器 QUIC 泄漏
      "AND,((NETWORK,UDP),(DST-PORT,443)),REJECT"

    ])
    .concat(customProxyRules)
    .concat([

      // --------------------------------------------------------------
      // 1) Google / Antigravity 显式规则（避免 .cn 域被直连截胡）
      // --------------------------------------------------------------

      // Antigravity / Gemini / CloudCode 核心域
      "DOMAIN,daily-cloudcode-pa.googleapis.com,Google",
      "DOMAIN,cloudcode-pa.googleapis.com,Google",
      "DOMAIN-SUFFIX,antigravity.google,Google",
      "DOMAIN,antigravity-unleash.goog,Google",
      "DOMAIN-SUFFIX,deepmind.com,Google",
      "DOMAIN-SUFFIX,google.dev,Google",
      "DOMAIN-SUFFIX,goog,Google",

      // 最容易漏走 DIRECT 的 .cn 与安全浏览域
      "DOMAIN,safebrowsing.googleapis.com,Google",
      "DOMAIN-SUFFIX,services.googleapis.cn,Google",
      "DOMAIN-SUFFIX,googleapis.cn,Google",
      "DOMAIN-SUFFIX,gstatic.cn,Google",
      "DOMAIN-SUFFIX,google.cn,Google",
      "DOMAIN-SUFFIX,google.com.hk,Google",

      // Google 核心服务 / 账号 / Gmail / 地图 / API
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

      // 配套基础设施 / 验证 / 下载 / 统计 / Android / Chrome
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

      // Google（rule-provider 兜底）
      "RULE-SET,Google,Google"

    ])
    .concat(customDirectRules)
    .concat([

      // --------------------------------------------------------------
      // 2) 内地网址白名单 —— 仅名单内走直连
      // --------------------------------------------------------------
      "DOMAIN-SUFFIX,cn,DIRECT",
      "RULE-SET,ChinaDirect,DIRECT",
      "GEOSITE,cn,DIRECT",
      "RULE-SET,ChinaIP,DIRECT,no-resolve",
      "GEOIP,cn,DIRECT,no-resolve",

      // --------------------------------------------------------------
      // 3) Final —— 不在内地名单上的所有网址全部走代理
      // --------------------------------------------------------------
      "MATCH," + CHAIN.exitGroup

    ]);


  // ================================================================
  // 16. Return generated config
  // ================================================================

  return config;

};
