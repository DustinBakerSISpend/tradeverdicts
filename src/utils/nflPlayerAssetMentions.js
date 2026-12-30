const normalizeSearchText = (value = "") =>
  String(value)
    .normalize("NFKD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .replace(/(?<=[a-z])\.(?=[a-z])/g, "")
    .replace(/[’']/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .replace(/\b(?:jr|sr|ii|iii|iv)\b/g, " ")
    .replace(/\s+/g, " ")
    .trim();

// Exact, first-party-confirmed name variants on four existing public profiles.
// Keep this explicit rather than splitting every slash-name or matching other
// people who share a surname. A selected draft pick is not a player transfer.
// Kilmer: Washington franchise history (1971 Saints trade).
// Rashad: Minnesota Vikings Ring of Honor biography (1974/1976 moves).
// Baker: Detroit Lions history and Cleveland Browns 1990 media guide.
const verifiedDirectPlayerAssetAliases = {
  "bill-kilmer": ["Billy Kilmer"],
  "bill-kilmer-billy-kilmer": ["Billy Kilmer"],
  "al-baker-bubba-baker": ["Al 'Bubba' Baker"],
  "bobby-lee-johnson-bobby-johnson-lee": ["Bobby Johnson"],
  "jim-hill-webster": ["Jim Hill"],
  "joe-johnson-pernell": ["Joe Johnson"],
  "john-smith-c": ["John Smith"],
  "ahmad-rashad-bobby-moore": [
    "Ahmad Rashad",
    "Ahmad Rashad (formerly Bobby Moore)",
  ],
};

// A disambiguating label (position/era) is not part of the traded player's name.
// These exact match keys come from each player's existing explicit-only associations
// and the trade's recorded receiving team, asset type and player/pick text.
const exactDisambiguatedAssets = {
  "bob-miller-marguesse": {
    "PHI-1959-0044": ["philadelphia-eagles", "player", "Bob Miller"],
  },
  "james-williams": {
    "BUF-1994-0247": ["arizona-cardinals", "player", "James Williams"],
  },
  "james-williams-te-1983": {
    "NYG-1982-0222": ["new-england-patriots", "pick", "1983 tenth-round pick (#264-James Williams; originally described as 1982 eleventh-round compensation)"],
  },
  "james-williams-lb-1990": {
    "MIN-1989-10-12-0177": ["dallas-cowboys", "pick", "1990 sixth-round pick (No. 158, later traded to New Orleans; Saints selected James Williams)"],
    "RAI-1990-0238": ["new-orleans-saints", "pick", "1990 sixth round pick (#158-James Williams (Edward))"],
    "RAI-1990-0239": ["las-vegas-raiders", "pick", "1990 sixth round pick (#158-James Williams (Edward))"],
  },
  "james-williams-lb-2024": {
    "PHI-2022-0438": ["tennessee-titans", "pick", "2024 7th round pick (242nd overall, James Williams)"],
  },
};

export const getPlayerAssetMentions = (player, trade) => {
  const playerSearchName = normalizeSearchText(player.name);
  const normalizedVerifiedAssetAliases = (verifiedDirectPlayerAssetAliases[player.slug] || []).map(normalizeSearchText);
  const explicitlyLinked = Array.isArray(player.tradeSlugs) && player.tradeSlugs.includes(trade.slug);
  // Accept the archive's recorded alternate names only within an explicit trade
  // relationship, and only when an actual asset supplies the matching name.
  // Never use this to combine profiles or attach new transactions.
  const explicitSpellingVariants = explicitlyLinked
    ? String(player.name || "").split(/\s+\/\s+/)
        .flatMap(name => [name, name.replace(/\s+\([^()]+\)\??\s*$/, "")])
        .map(normalizeSearchText)
        .filter(name => name && name.split(" ").length >= 2)
    : [];

  return Object.entries(
    trade.assetsReceived &&
      typeof trade.assetsReceived === "object"
      ? trade.assetsReceived
      : {}
  ).flatMap(([team, items]) =>
    (Array.isArray(items) ? items : [])
      .filter((item) => {
        const reviewedIdentity = exactDisambiguatedAssets[player.slug];
        if (reviewedIdentity) {
          const expected = reviewedIdentity[trade.id];
          return Boolean(expected && team === expected[0] &&
            String(item?.type || "").toLowerCase() === expected[1] &&
            String(item?.asset || "").trim() === expected[2]);
        }
        // Exact historical identity: avoid generic matching and suffix collisions.
        if (player.slug === "john-baker-johnny-baker") {
          const rawAsset = String(item?.asset || "").trim();
          const type = String(item?.type || "").toLowerCase();
          return (
            (trade.id === "LAC-1967-0022" && team === "los-angeles-chargers" &&
              type === "player" && rawAsset === "Johnny Baker") ||
            (trade.id === "RAM-1962-0101" && team === "los-angeles-rams" &&
              type === "pick" && rawAsset === "1963 third round pick (#37-John Baker (b) / Johnny Baker)")
          );
        }
        // Distinguish the Wisconsin defensive back from the Richmond quarterback.
        if (player.slug === "ron-smith" || player.slug === "ron-smith-c") {
          const identityAssets = {
            "ron-smith": {
              "RAM-1968-0146": ["los-angeles-rams", "player", "Ron Smith"],
              "RAM-1970-0185": ["chicago-bears", "player", "Ron Smith (b. 1943-05-03)"],
              "LAC-1973-0090": ["los-angeles-chargers", "player", "Ron Smith (b. 1943-05-03)"],
              "RAI-1974-0105": ["las-vegas-raiders", "player", "Ron Smith (b. 1943-05-03)"],
            },
            "ron-smith-c": {
              "GB-1966-0149": ["green-bay-packers", "player", "Ron Smith (C.)"],
              "PIT-1966-0156": ["pittsburgh-steelers", "player", "Ron Smith"],
            },
          };
          const expected = identityAssets[player.slug][trade.id];
          return Boolean(expected && team === expected[0] &&
            String(item?.type || "").toLowerCase() === expected[1] &&
            String(item?.asset || "").trim() === expected[2]);
        }
        const asset = normalizeSearchText(item?.asset || "");
        const type = String(item?.type || "").toLowerCase();
        // Historical assets often supply a birth name in parentheses or a
        // quoted nickname. Use those variants only on an explicit trade link.
        const playerAssetSpellings = type === "player" && explicitlyLinked
          ? [
              String(item.asset || "").replace(/\s+\([^()]+\)\??\s*$/, ""),
              String(item.asset || "").replace(/\s+["\u201c][^"\u201d]+["\u201d]\s+/g, " "),
            ].map(normalizeSearchText)
          : [];

        return (
          (playerSearchName && ` ${asset} `.includes(` ${playerSearchName} `)) ||
          (type === "player" && normalizedVerifiedAssetAliases.includes(asset)) ||
          (type === "player" && explicitSpellingVariants.includes(asset)) ||
          (type === "player" && playerAssetSpellings.some(name=>explicitSpellingVariants.includes(name))) ||
          (type === "pick" && explicitSpellingVariants.some(name => ` ${asset} `.includes(` ${name} `)))
        );
      })
      .map((item) => ({
        team,
        type: String(item.type || "asset").trim(),
        asset: String(item.asset || "").trim(),
      }))
  );
};
