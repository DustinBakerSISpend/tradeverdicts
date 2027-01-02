// NBA period labels: https://cdn.nba.com/manage/2026/10/2026-27-NBA-Guide_v2.pdf
const franchiseEras = { nba: {
  "source": "https://cdn.nba.com/manage/2026/10/2026-27-NBA-Guide_v2.pdf",
  "teams": {
    "atlanta-hawks": [
      [
        1949,
        "Tri-Cities Blackhawks"
      ],
      [
        1951,
        "Milwaukee Hawks"
      ],
      [
        1955,
        "St. Louis Hawks"
      ],
      [
        1968,
        "Atlanta Hawks"
      ]
    ],
    "brooklyn-nets": [
      [
        1967,
        "New Jersey Americans"
      ],
      [
        1968,
        "New York Nets"
      ],
      [
        1977,
        "New Jersey Nets"
      ],
      [
        2012,
        "Brooklyn Nets"
      ]
    ],
    "charlotte-hornets": [
      [
        1988,
        "Charlotte Hornets"
      ],
      [
        2004,
        "Charlotte Bobcats"
      ],
      [
        2014,
        "Charlotte Hornets"
      ]
    ],
    "denver-nuggets": [
      [
        1967,
        "Denver Rockets"
      ],
      [
        1974,
        "Denver Nuggets"
      ]
    ],
    "detroit-pistons": [
      [
        1948,
        "Fort Wayne Pistons"
      ],
      [
        1957,
        "Detroit Pistons"
      ]
    ],
    "golden-state-warriors": [
      [
        1946,
        "Philadelphia Warriors"
      ],
      [
        1962,
        "San Francisco Warriors"
      ],
      [
        1971,
        "Golden State Warriors"
      ]
    ],
    "houston-rockets": [
      [
        1967,
        "San Diego Rockets"
      ],
      [
        1971,
        "Houston Rockets"
      ]
    ],
    "los-angeles-clippers": [
      [
        1970,
        "Buffalo Braves"
      ],
      [
        1978,
        "San Diego Clippers"
      ],
      [
        1984,
        "Los Angeles Clippers"
      ]
    ],
    "los-angeles-lakers": [
      [
        1948,
        "Minneapolis Lakers"
      ],
      [
        1960,
        "Los Angeles Lakers"
      ]
    ],
    "memphis-grizzlies": [
      [
        1995,
        "Vancouver Grizzlies"
      ],
      [
        2001,
        "Memphis Grizzlies"
      ]
    ],
    "new-orleans-pelicans": [
      [
        2002,
        "New Orleans Hornets"
      ],
      [
        2005,
        "New Orleans/Oklahoma City Hornets"
      ],
      [
        2007,
        "New Orleans Hornets"
      ],
      [
        2013,
        "New Orleans Pelicans"
      ]
    ],
    "oklahoma-city-thunder": [
      [
        1967,
        "Seattle SuperSonics"
      ],
      [
        2008,
        "Oklahoma City Thunder"
      ]
    ],
    "philadelphia-76ers": [
      [
        1949,
        "Syracuse Nationals"
      ],
      [
        1963,
        "Philadelphia 76ers"
      ]
    ],
    "sacramento-kings": [
      [
        1948,
        "Rochester Royals"
      ],
      [
        1957,
        "Cincinnati Royals"
      ],
      [
        1972,
        "Kansas City-Omaha Kings"
      ],
      [
        1975,
        "Kansas City Kings"
      ],
      [
        1985,
        "Sacramento Kings"
      ]
    ],
    "san-antonio-spurs": [
      [
        1967,
        "Dallas Chaparrals"
      ],
      [
        1970,
        "Texas Chaparrals"
      ],
      [
        1971,
        "Dallas Chaparrals"
      ],
      [
        1973,
        "San Antonio Spurs"
      ]
    ],
    "utah-jazz": [
      [
        1974,
        "New Orleans Jazz"
      ],
      [
        1979,
        "Utah Jazz"
      ]
    ],
    "washington-wizards": [
      [
        1961,
        "Chicago Packers"
      ],
      [
        1962,
        "Chicago Zephyrs"
      ],
      [
        1963,
        "Baltimore Bullets"
      ],
      [
        1973,
        "Capital Bullets"
      ],
      [
        1974,
        "Washington Bullets"
      ],
      [
        1997,
        "Washington Wizards"
      ]
    ]
  }
} };

// The league guide dates franchise eras by the starting year of the season.
// Use July 1 for season boundaries, with official club-documented exceptions.
const exact = {
  "brooklyn-nets": [[1968,"07-15"],[2012,"04-30"]],
  "charlotte-hornets": [[2004,"01-01"],[2014,"05-20"]],
  "houston-rockets": [[1971,"06-23"]],
  "memphis-grizzlies": [[2001,"07-03"]],
  "oklahoma-city-thunder": [[2008,"07-02"]],
  "utah-jazz": [[1979,"06-01"]],
  // Charlotte's 2004 expansion draft was already under the Bobcats name.
  // Brooklyn's official introduction was April 30, 2012.
  // The 2005-06 temporary New Orleans/Oklahoma City identity followed Katrina.
  "new-orleans-pelicans": [[2005,"09-01"]]
};
export function historicalNbaTeamName(slug, date, fallback) {
  const years = franchiseEras.nba.teams[slug];
  if (!years || !/^\d{4}-\d{2}-\d{2}$/.test(date ?? "")) return fallback;
  return years.findLast(([start]) => {
    const boundary = exact[slug]?.find(([y]) => y === start)?.[1] ?? "07-01";
    return `${start}-${boundary}` <= date;
  })?.[1] ?? years[0]?.[1] ?? fallback;
}
