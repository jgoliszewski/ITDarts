// Made by capture.ts (npm run catalog:screens); do not edit.
import type { ClientState } from '../../../../server/protocol.ts';

export const SCREENS: { id: string; label: string; state: ClientState }[] = [
 {
  "id": "lobby",
  "label": "Lobby",
  "state": {
   "pilot": {
    "clientId": "",
    "deviceName": "Laptop",
    "connected": true
   },
   "board": {
    "address": "192.168.1.50:3180",
    "fake": false,
    "connected": true,
    "version": "0.27.0",
    "detecting": true,
    "lastEvent": null,
    "log": [],
    "frameAt": null,
    "raw": null,
    "takeout": {
     "active": false,
     "since": null
    },
    "busy": null
   },
   "match": null,
   "lastMatch": {
    "id": 101,
    "game": "x01",
    "description": "X01 · 501 · Double out · First to 1 leg",
    "endedAt": 1797256897720,
    "status": "finished",
    "tournament": false,
    "players": [
     {
      "playerId": 1,
      "name": "Ania",
      "value": "1",
      "avg": 180,
      "winner": true,
      "left": false
     },
     {
      "playerId": 2,
      "name": "Bartek",
      "value": "0",
      "avg": 60,
      "winner": false,
      "left": false
     },
     {
      "playerId": 3,
      "name": "Kuba",
      "value": "1",
      "avg": 180,
      "winner": true,
      "left": false
     },
     {
      "playerId": 4,
      "name": "Ola",
      "value": "0",
      "avg": 60,
      "winner": false,
      "left": false
     },
     {
      "playerId": 5,
      "name": "Maksymilian Wierzbicki",
      "value": "1",
      "avg": 141,
      "winner": true,
      "left": false
     }
    ],
    "checkout": "D12",
    "teams": [
     [
      0,
      2,
      4
     ],
     [
      1,
      3
     ]
    ]
   },
   "summary": null,
   "players": [
    {
     "id": 1,
     "name": "Ania",
     "archived": false,
     "avatar": {
      "kind": "figure",
      "color": "#E0325F",
      "fig": {
       "skin": "#EBC2A4",
       "hair": "long",
       "hairColor": "#8a4b2a",
       "beard": "none",
       "beardColor": "#3a2a22",
       "glasses": "none",
       "earrings": "none",
       "hat": "none",
       "top": "vneck",
       "topColor": "auto"
      }
     }
    },
    {
     "id": 2,
     "name": "Bartek",
     "archived": false,
     "avatar": {
      "kind": "figure",
      "color": "#16B2C9",
      "fig": {
       "skin": "#EBC2A4",
       "hair": "quiff",
       "hairColor": "#3a2a22",
       "beard": "short",
       "beardColor": "#3a2a22",
       "glasses": "none",
       "earrings": "none",
       "hat": "none",
       "top": "hoodie",
       "topColor": "auto"
      }
     }
    },
    {
     "id": 6,
     "name": "Ewa",
     "archived": false,
     "avatar": {
      "kind": "initials",
      "color": null
     }
    },
    {
     "id": 3,
     "name": "Kuba",
     "archived": false,
     "avatar": {
      "kind": "icon",
      "color": "#F5D63D",
      "icon": "crown"
     }
    },
    {
     "id": 5,
     "name": "Maksymilian Wierzbicki",
     "archived": false,
     "avatar": {
      "kind": "figure",
      "color": "#3CCB7F",
      "fig": {
       "skin": "#7B4D33",
       "hair": "afro",
       "hairColor": "#1b1b1f",
       "beard": "none",
       "beardColor": "#3a2a22",
       "glasses": "none",
       "earrings": "none",
       "hat": "headphones",
       "top": "jersey",
       "topColor": "auto"
      }
     }
    },
    {
     "id": 4,
     "name": "Ola",
     "archived": false,
     "avatar": {
      "kind": "figure",
      "color": "#4F8CFF",
      "fig": {
       "skin": "#F6DCC6",
       "hair": "bun",
       "hairColor": "#e0c27a",
       "beard": "none",
       "beardColor": "#3a2a22",
       "glasses": "round",
       "earrings": "none",
       "hat": "none",
       "top": "collar",
       "topColor": "#2B2B33"
      }
     }
    },
    {
     "id": 7,
     "name": "Tomek",
     "archived": false,
     "avatar": {
      "kind": "icon",
      "color": "#FF7A59",
      "icon": "flame"
     }
    },
    {
     "id": 8,
     "name": "Zosia",
     "archived": false,
     "avatar": {
      "kind": "initials",
      "color": "#F472B6"
     }
    }
   ],
   "recentPlayerIds": [
    1,
    2,
    3,
    4,
    5,
    8,
    6,
    7
   ],
   "urls": [
    "http://192.168.1.115:3000/",
    "http://172.22.16.1:3000/"
   ],
   "showQr": false,
   "rotateBoardDue": false,
   "boardTest": null,
   "howTo": null,
   "effects": {
    "sounds": true,
    "caller": true,
    "leds": true,
    "master": 80,
    "muted": false,
    "volume": 80,
    "rev": 0
   },
   "quickGames": {
    "solo": [
     {
      "game": "121",
      "options": {
       "visits": 4,
       "refill": false
      }
     },
     null,
     null
    ],
    "multi": [
     {
      "game": "x01",
      "options": {
       "startScore": 501,
       "checkIn": "straight",
       "checkOut": "double",
       "matchMode": {
        "kind": "off"
       },
       "maxRounds": 0
      }
     },
     null,
     null
    ]
   },
   "lang": "en",
   "tournaments": [],
   "tournamentHistory": [],
   "shownTournament": null,
   "summaryTournament": null,
   "you": {
    "clientId": "kiosk",
    "isPilot": true,
    "isLocal": true
   }
  }
 },
 {
  "id": "x01-2",
  "label": "X01 · 2 players",
  "state": {
   "pilot": {
    "clientId": "",
    "deviceName": "Laptop",
    "connected": true
   },
   "board": {
    "address": "192.168.1.50:3180",
    "fake": false,
    "connected": true,
    "version": "0.27.0",
    "detecting": true,
    "lastEvent": null,
    "log": [],
    "frameAt": null,
    "raw": null,
    "takeout": {
     "active": false,
     "since": null
    },
    "busy": null
   },
   "match": {
    "key": "6acc54da-6996-4f12-8f89-d6fa857a5307",
    "game": "x01",
    "options": {
     "startScore": 501,
     "checkIn": "straight",
     "checkOut": "double",
     "matchMode": {
      "kind": "legs",
      "firstTo": 2
     },
     "bullOff": "off",
     "maxRounds": 0
    },
    "description": "X01 · 501 · Double out · First to 2 legs",
    "roster": [
     {
      "playerId": 1,
      "name": "Ania"
     },
     {
      "playerId": 2,
      "name": "Bartek"
     }
    ],
    "startedAt": 1797256897452,
    "view": {
     "phase": "throwing",
     "current": 0,
     "thrower": 0,
     "teams": null,
     "set": 1,
     "legNo": 1,
     "scores": [
      81,
      375
     ],
     "legs": [
      0,
      0
     ],
     "sets": [
      0,
      0
     ],
     "checkedIn": [
      true,
      true
     ],
     "visit": {
      "player": 0,
      "darts": [
       {
        "dart": {
         "n": 20,
         "m": 3
        },
        "coords": {
         "x": -0.044105204060813946,
         "y": 0.6076641419087113
        },
        "at": 1797256897604
       }
      ],
      "total": 60,
      "bust": false,
      "checkout": false,
      "dartsLeft": 2
     },
     "checkout": "T19 · D12",
     "setup": null,
     "lastLeg": null,
     "matchWinner": null,
     "stats": [
      {
       "legAvg": 180,
       "matchAvg": 180,
       "bestVisit": 180,
       "c60": 0,
       "c80": 0,
       "c100": 2,
       "lastVisits": [
        180,
        180
       ],
       "legVisits": [
        180,
        180
       ]
      },
      {
       "legAvg": 63,
       "matchAvg": 63,
       "bestVisit": 100,
       "c60": 0,
       "c80": 0,
       "c100": 1,
       "lastVisits": [
        26,
        100
       ],
       "legVisits": [
        26,
        100
       ]
      }
     ],
     "teamStats": [],
     "bullOff": null,
     "order": [
      0,
      1
     ],
     "removed": [
      null,
      null
     ]
    },
    "resumed": false,
    "lastFix": null,
    "record": null,
    "intro": false,
    "newRecord": null,
    "bullTakeout": false,
    "turnPass": 4,
    "tournament": null
   },
   "lastMatch": {
    "id": 99,
    "game": "atc",
    "description": "ATC · Any · 1–20 · Skips",
    "endedAt": 1797256897441,
    "status": "finished",
    "tournament": false,
    "players": [
     {
      "playerId": 4,
      "name": "Ola",
      "value": "30 darts",
      "avg": null,
      "winner": true,
      "left": false
     }
    ],
    "checkout": null,
    "teams": null
   },
   "summary": null,
   "players": [
    {
     "id": 1,
     "name": "Ania",
     "archived": false,
     "avatar": {
      "kind": "figure",
      "color": "#E0325F",
      "fig": {
       "skin": "#EBC2A4",
       "hair": "long",
       "hairColor": "#8a4b2a",
       "beard": "none",
       "beardColor": "#3a2a22",
       "glasses": "none",
       "earrings": "none",
       "hat": "none",
       "top": "vneck",
       "topColor": "auto"
      }
     }
    },
    {
     "id": 2,
     "name": "Bartek",
     "archived": false,
     "avatar": {
      "kind": "figure",
      "color": "#16B2C9",
      "fig": {
       "skin": "#EBC2A4",
       "hair": "quiff",
       "hairColor": "#3a2a22",
       "beard": "short",
       "beardColor": "#3a2a22",
       "glasses": "none",
       "earrings": "none",
       "hat": "none",
       "top": "hoodie",
       "topColor": "auto"
      }
     }
    },
    {
     "id": 6,
     "name": "Ewa",
     "archived": false,
     "avatar": {
      "kind": "initials",
      "color": null
     }
    },
    {
     "id": 3,
     "name": "Kuba",
     "archived": false,
     "avatar": {
      "kind": "icon",
      "color": "#F5D63D",
      "icon": "crown"
     }
    },
    {
     "id": 5,
     "name": "Maksymilian Wierzbicki",
     "archived": false,
     "avatar": {
      "kind": "figure",
      "color": "#3CCB7F",
      "fig": {
       "skin": "#7B4D33",
       "hair": "afro",
       "hairColor": "#1b1b1f",
       "beard": "none",
       "beardColor": "#3a2a22",
       "glasses": "none",
       "earrings": "none",
       "hat": "headphones",
       "top": "jersey",
       "topColor": "auto"
      }
     }
    },
    {
     "id": 4,
     "name": "Ola",
     "archived": false,
     "avatar": {
      "kind": "figure",
      "color": "#4F8CFF",
      "fig": {
       "skin": "#F6DCC6",
       "hair": "bun",
       "hairColor": "#e0c27a",
       "beard": "none",
       "beardColor": "#3a2a22",
       "glasses": "round",
       "earrings": "none",
       "hat": "none",
       "top": "collar",
       "topColor": "#2B2B33"
      }
     }
    },
    {
     "id": 7,
     "name": "Tomek",
     "archived": false,
     "avatar": {
      "kind": "icon",
      "color": "#FF7A59",
      "icon": "flame"
     }
    },
    {
     "id": 8,
     "name": "Zosia",
     "archived": false,
     "avatar": {
      "kind": "initials",
      "color": "#F472B6"
     }
    }
   ],
   "recentPlayerIds": [
    4,
    2,
    1,
    8,
    6,
    3,
    7
   ],
   "urls": [
    "http://192.168.1.115:3000/",
    "http://172.22.16.1:3000/"
   ],
   "showQr": false,
   "rotateBoardDue": false,
   "boardTest": null,
   "howTo": null,
   "effects": {
    "sounds": true,
    "caller": true,
    "leds": true,
    "master": 80,
    "muted": false,
    "volume": 80,
    "rev": 0
   },
   "quickGames": {
    "solo": [
     {
      "game": "121",
      "options": {
       "visits": 4,
       "refill": false
      }
     },
     null,
     null
    ],
    "multi": [
     {
      "game": "x01",
      "options": {
       "startScore": 501,
       "checkIn": "straight",
       "checkOut": "double",
       "matchMode": {
        "kind": "off"
       },
       "maxRounds": 0
      }
     },
     null,
     null
    ]
   },
   "lang": "en",
   "tournaments": [],
   "tournamentHistory": [],
   "shownTournament": null,
   "summaryTournament": null,
   "you": {
    "clientId": "kiosk",
    "isPilot": true,
    "isLocal": true
   }
  }
 },
 {
  "id": "x01-leg",
  "label": "X01 · Leg won",
  "state": {
   "pilot": {
    "clientId": "",
    "deviceName": "Laptop",
    "connected": true
   },
   "board": {
    "address": "192.168.1.50:3180",
    "fake": false,
    "connected": true,
    "version": "0.27.0",
    "detecting": true,
    "lastEvent": null,
    "log": [],
    "frameAt": null,
    "raw": null,
    "takeout": {
     "active": false,
     "since": null
    },
    "busy": null
   },
   "match": {
    "key": "6acc54da-6996-4f12-8f89-d6fa857a5307",
    "game": "x01",
    "options": {
     "startScore": 501,
     "checkIn": "straight",
     "checkOut": "double",
     "matchMode": {
      "kind": "legs",
      "firstTo": 2
     },
     "bullOff": "off",
     "maxRounds": 0
    },
    "description": "X01 · 501 · Double out · First to 2 legs",
    "roster": [
     {
      "playerId": 1,
      "name": "Ania"
     },
     {
      "playerId": 2,
      "name": "Bartek"
     }
    ],
    "startedAt": 1797256897452,
    "view": {
     "phase": "legWon",
     "current": 0,
     "thrower": 0,
     "teams": null,
     "set": 1,
     "legNo": 1,
     "scores": [
      0,
      375
     ],
     "legs": [
      1,
      0
     ],
     "sets": [
      0,
      0
     ],
     "checkedIn": [
      true,
      true
     ],
     "visit": {
      "player": 0,
      "darts": [
       {
        "dart": {
         "n": 20,
         "m": 3
        },
        "coords": {
         "x": -0.044105204060813946,
         "y": 0.6076641419087113
        },
        "at": 1797256897604
       },
       {
        "dart": {
         "n": 19,
         "m": 3
        },
        "coords": {
         "x": -0.15457654735760865,
         "y": -0.5714463080544473
        },
        "at": 1797256897605
       },
       {
        "dart": {
         "n": 12,
         "m": 2
        },
        "coords": {
         "x": -0.5669535645355025,
         "y": 0.8009429529421029
        },
        "at": 1797256897607
       }
      ],
      "total": 141,
      "bust": false,
      "checkout": true,
      "dartsLeft": 0
     },
     "checkout": null,
     "setup": null,
     "lastLeg": {
      "winner": 0,
      "checkout": {
       "n": 12,
       "m": 2
      },
      "closer": 0,
      "darts": 9,
      "avg": 167
     },
     "matchWinner": null,
     "stats": [
      {
       "legAvg": 167,
       "matchAvg": 167,
       "bestVisit": 180,
       "c60": 0,
       "c80": 0,
       "c100": 3,
       "lastVisits": [
        180,
        180,
        141
       ],
       "legVisits": [
        180,
        180,
        141
       ]
      },
      {
       "legAvg": 63,
       "matchAvg": 63,
       "bestVisit": 100,
       "c60": 0,
       "c80": 0,
       "c100": 1,
       "lastVisits": [
        26,
        100
       ],
       "legVisits": [
        26,
        100
       ]
      }
     ],
     "teamStats": [],
     "bullOff": null,
     "order": [
      0,
      1
     ],
     "removed": [
      null,
      null
     ]
    },
    "resumed": false,
    "lastFix": null,
    "record": null,
    "intro": false,
    "newRecord": null,
    "bullTakeout": false,
    "turnPass": 4,
    "tournament": null
   },
   "lastMatch": {
    "id": 99,
    "game": "atc",
    "description": "ATC · Any · 1–20 · Skips",
    "endedAt": 1797256897441,
    "status": "finished",
    "tournament": false,
    "players": [
     {
      "playerId": 4,
      "name": "Ola",
      "value": "30 darts",
      "avg": null,
      "winner": true,
      "left": false
     }
    ],
    "checkout": null,
    "teams": null
   },
   "summary": null,
   "players": [
    {
     "id": 1,
     "name": "Ania",
     "archived": false,
     "avatar": {
      "kind": "figure",
      "color": "#E0325F",
      "fig": {
       "skin": "#EBC2A4",
       "hair": "long",
       "hairColor": "#8a4b2a",
       "beard": "none",
       "beardColor": "#3a2a22",
       "glasses": "none",
       "earrings": "none",
       "hat": "none",
       "top": "vneck",
       "topColor": "auto"
      }
     }
    },
    {
     "id": 2,
     "name": "Bartek",
     "archived": false,
     "avatar": {
      "kind": "figure",
      "color": "#16B2C9",
      "fig": {
       "skin": "#EBC2A4",
       "hair": "quiff",
       "hairColor": "#3a2a22",
       "beard": "short",
       "beardColor": "#3a2a22",
       "glasses": "none",
       "earrings": "none",
       "hat": "none",
       "top": "hoodie",
       "topColor": "auto"
      }
     }
    },
    {
     "id": 6,
     "name": "Ewa",
     "archived": false,
     "avatar": {
      "kind": "initials",
      "color": null
     }
    },
    {
     "id": 3,
     "name": "Kuba",
     "archived": false,
     "avatar": {
      "kind": "icon",
      "color": "#F5D63D",
      "icon": "crown"
     }
    },
    {
     "id": 5,
     "name": "Maksymilian Wierzbicki",
     "archived": false,
     "avatar": {
      "kind": "figure",
      "color": "#3CCB7F",
      "fig": {
       "skin": "#7B4D33",
       "hair": "afro",
       "hairColor": "#1b1b1f",
       "beard": "none",
       "beardColor": "#3a2a22",
       "glasses": "none",
       "earrings": "none",
       "hat": "headphones",
       "top": "jersey",
       "topColor": "auto"
      }
     }
    },
    {
     "id": 4,
     "name": "Ola",
     "archived": false,
     "avatar": {
      "kind": "figure",
      "color": "#4F8CFF",
      "fig": {
       "skin": "#F6DCC6",
       "hair": "bun",
       "hairColor": "#e0c27a",
       "beard": "none",
       "beardColor": "#3a2a22",
       "glasses": "round",
       "earrings": "none",
       "hat": "none",
       "top": "collar",
       "topColor": "#2B2B33"
      }
     }
    },
    {
     "id": 7,
     "name": "Tomek",
     "archived": false,
     "avatar": {
      "kind": "icon",
      "color": "#FF7A59",
      "icon": "flame"
     }
    },
    {
     "id": 8,
     "name": "Zosia",
     "archived": false,
     "avatar": {
      "kind": "initials",
      "color": "#F472B6"
     }
    }
   ],
   "recentPlayerIds": [
    4,
    2,
    1,
    8,
    6,
    3,
    7
   ],
   "urls": [
    "http://192.168.1.115:3000/",
    "http://172.22.16.1:3000/"
   ],
   "showQr": false,
   "rotateBoardDue": false,
   "boardTest": null,
   "howTo": null,
   "effects": {
    "sounds": true,
    "caller": true,
    "leds": true,
    "master": 80,
    "muted": false,
    "volume": 80,
    "rev": 0
   },
   "quickGames": {
    "solo": [
     {
      "game": "121",
      "options": {
       "visits": 4,
       "refill": false
      }
     },
     null,
     null
    ],
    "multi": [
     {
      "game": "x01",
      "options": {
       "startScore": 501,
       "checkIn": "straight",
       "checkOut": "double",
       "matchMode": {
        "kind": "off"
       },
       "maxRounds": 0
      }
     },
     null,
     null
    ]
   },
   "lang": "en",
   "tournaments": [],
   "tournamentHistory": [],
   "shownTournament": null,
   "summaryTournament": null,
   "you": {
    "clientId": "kiosk",
    "isPilot": true,
    "isLocal": true
   }
  }
 },
 {
  "id": "x01-match",
  "label": "X01 · Match won",
  "state": {
   "pilot": {
    "clientId": "",
    "deviceName": "Laptop",
    "connected": true
   },
   "board": {
    "address": "192.168.1.50:3180",
    "fake": false,
    "connected": true,
    "version": "0.27.0",
    "detecting": true,
    "lastEvent": null,
    "log": [],
    "frameAt": null,
    "raw": null,
    "takeout": {
     "active": false,
     "since": null
    },
    "busy": null
   },
   "match": {
    "key": "6acc54da-6996-4f12-8f89-d6fa857a5307",
    "game": "x01",
    "options": {
     "startScore": 501,
     "checkIn": "straight",
     "checkOut": "double",
     "matchMode": {
      "kind": "legs",
      "firstTo": 2
     },
     "bullOff": "off",
     "maxRounds": 0
    },
    "description": "X01 · 501 · Double out · First to 2 legs",
    "roster": [
     {
      "playerId": 1,
      "name": "Ania"
     },
     {
      "playerId": 2,
      "name": "Bartek"
     }
    ],
    "startedAt": 1797256897452,
    "view": {
     "phase": "matchWon",
     "current": 0,
     "thrower": 0,
     "teams": null,
     "set": 1,
     "legNo": 2,
     "scores": [
      0,
      475
     ],
     "legs": [
      2,
      0
     ],
     "sets": [
      0,
      0
     ],
     "checkedIn": [
      true,
      true
     ],
     "visit": {
      "player": 0,
      "darts": [
       {
        "dart": {
         "n": 20,
         "m": 3
        },
        "coords": {
         "x": 0.0647569993199308,
         "y": 0.6175577538303301
        },
        "at": 1797256897642
       },
       {
        "dart": {
         "n": 19,
         "m": 3
        },
        "coords": {
         "x": -0.13215138482790337,
         "y": -0.5864930446159884
        },
        "at": 1797256897644
       },
       {
        "dart": {
         "n": 12,
         "m": 2
        },
        "coords": {
         "x": -0.5028447423995325,
         "y": 0.8309955781077714
        },
        "at": 1797256897646
       }
      ],
      "total": 141,
      "bust": false,
      "checkout": true,
      "dartsLeft": 0
     },
     "checkout": null,
     "setup": null,
     "lastLeg": {
      "winner": 0,
      "checkout": {
       "n": 12,
       "m": 2
      },
      "closer": 0,
      "darts": 9,
      "avg": 167
     },
     "matchWinner": 0,
     "stats": [
      {
       "legAvg": 167,
       "matchAvg": 167,
       "bestVisit": 180,
       "c60": 0,
       "c80": 0,
       "c100": 6,
       "lastVisits": [
        180,
        180,
        141,
        180,
        180,
        141
       ],
       "legVisits": [
        180,
        180,
        141
       ]
      },
      {
       "legAvg": 8.67,
       "matchAvg": 30.4,
       "bestVisit": 100,
       "c60": 0,
       "c80": 0,
       "c100": 1,
       "lastVisits": [
        26,
        100,
        26,
        0,
        0
       ],
       "legVisits": [
        26,
        0,
        0
       ]
      }
     ],
     "teamStats": [],
     "bullOff": null,
     "order": [
      0,
      1
     ],
     "removed": [
      null,
      null
     ]
    },
    "resumed": false,
    "lastFix": null,
    "record": null,
    "intro": false,
    "newRecord": null,
    "bullTakeout": false,
    "turnPass": 10,
    "tournament": null
   },
   "lastMatch": {
    "id": 99,
    "game": "atc",
    "description": "ATC · Any · 1–20 · Skips",
    "endedAt": 1797256897441,
    "status": "finished",
    "tournament": false,
    "players": [
     {
      "playerId": 4,
      "name": "Ola",
      "value": "30 darts",
      "avg": null,
      "winner": true,
      "left": false
     }
    ],
    "checkout": null,
    "teams": null
   },
   "summary": null,
   "players": [
    {
     "id": 1,
     "name": "Ania",
     "archived": false,
     "avatar": {
      "kind": "figure",
      "color": "#E0325F",
      "fig": {
       "skin": "#EBC2A4",
       "hair": "long",
       "hairColor": "#8a4b2a",
       "beard": "none",
       "beardColor": "#3a2a22",
       "glasses": "none",
       "earrings": "none",
       "hat": "none",
       "top": "vneck",
       "topColor": "auto"
      }
     }
    },
    {
     "id": 2,
     "name": "Bartek",
     "archived": false,
     "avatar": {
      "kind": "figure",
      "color": "#16B2C9",
      "fig": {
       "skin": "#EBC2A4",
       "hair": "quiff",
       "hairColor": "#3a2a22",
       "beard": "short",
       "beardColor": "#3a2a22",
       "glasses": "none",
       "earrings": "none",
       "hat": "none",
       "top": "hoodie",
       "topColor": "auto"
      }
     }
    },
    {
     "id": 6,
     "name": "Ewa",
     "archived": false,
     "avatar": {
      "kind": "initials",
      "color": null
     }
    },
    {
     "id": 3,
     "name": "Kuba",
     "archived": false,
     "avatar": {
      "kind": "icon",
      "color": "#F5D63D",
      "icon": "crown"
     }
    },
    {
     "id": 5,
     "name": "Maksymilian Wierzbicki",
     "archived": false,
     "avatar": {
      "kind": "figure",
      "color": "#3CCB7F",
      "fig": {
       "skin": "#7B4D33",
       "hair": "afro",
       "hairColor": "#1b1b1f",
       "beard": "none",
       "beardColor": "#3a2a22",
       "glasses": "none",
       "earrings": "none",
       "hat": "headphones",
       "top": "jersey",
       "topColor": "auto"
      }
     }
    },
    {
     "id": 4,
     "name": "Ola",
     "archived": false,
     "avatar": {
      "kind": "figure",
      "color": "#4F8CFF",
      "fig": {
       "skin": "#F6DCC6",
       "hair": "bun",
       "hairColor": "#e0c27a",
       "beard": "none",
       "beardColor": "#3a2a22",
       "glasses": "round",
       "earrings": "none",
       "hat": "none",
       "top": "collar",
       "topColor": "#2B2B33"
      }
     }
    },
    {
     "id": 7,
     "name": "Tomek",
     "archived": false,
     "avatar": {
      "kind": "icon",
      "color": "#FF7A59",
      "icon": "flame"
     }
    },
    {
     "id": 8,
     "name": "Zosia",
     "archived": false,
     "avatar": {
      "kind": "initials",
      "color": "#F472B6"
     }
    }
   ],
   "recentPlayerIds": [
    4,
    2,
    1,
    8,
    6,
    3,
    7
   ],
   "urls": [
    "http://192.168.1.115:3000/",
    "http://172.22.16.1:3000/"
   ],
   "showQr": false,
   "rotateBoardDue": false,
   "boardTest": null,
   "howTo": null,
   "effects": {
    "sounds": true,
    "caller": true,
    "leds": true,
    "master": 80,
    "muted": false,
    "volume": 80,
    "rev": 0
   },
   "quickGames": {
    "solo": [
     {
      "game": "121",
      "options": {
       "visits": 4,
       "refill": false
      }
     },
     null,
     null
    ],
    "multi": [
     {
      "game": "x01",
      "options": {
       "startScore": 501,
       "checkIn": "straight",
       "checkOut": "double",
       "matchMode": {
        "kind": "off"
       },
       "maxRounds": 0
      }
     },
     null,
     null
    ]
   },
   "lang": "en",
   "tournaments": [],
   "tournamentHistory": [],
   "shownTournament": null,
   "summaryTournament": null,
   "you": {
    "clientId": "kiosk",
    "isPilot": true,
    "isLocal": true
   }
  }
 },
 {
  "id": "summary",
  "label": "Match summary",
  "state": {
   "pilot": {
    "clientId": "",
    "deviceName": "Laptop",
    "connected": true
   },
   "board": {
    "address": "192.168.1.50:3180",
    "fake": false,
    "connected": true,
    "version": "0.27.0",
    "detecting": true,
    "lastEvent": null,
    "log": [],
    "frameAt": null,
    "raw": null,
    "takeout": {
     "active": false,
     "since": null
    },
    "busy": null
   },
   "match": null,
   "lastMatch": {
    "id": 100,
    "game": "x01",
    "description": "X01 · 501 · Double out · First to 2 legs",
    "endedAt": 1797256897649,
    "status": "finished",
    "tournament": false,
    "players": [
     {
      "playerId": 1,
      "name": "Ania",
      "value": "2",
      "avg": 167,
      "winner": true,
      "left": false
     },
     {
      "playerId": 2,
      "name": "Bartek",
      "value": "0",
      "avg": 30.4,
      "winner": false,
      "left": false
     }
    ],
    "checkout": "D12",
    "teams": null
   },
   "summary": {
    "game": "x01",
    "description": "X01 · 501 · Double out · First to 2 legs",
    "kicker": "WINNER",
    "title": "Ania",
    "line": "2–0",
    "names": [
     "Ania",
     "Bartek"
    ],
    "ids": [
     1,
     2
    ],
    "left": [
     false,
     false
    ],
    "heat": [
     {
      "darts": [
       [
        -0.0472,
        0.5887
       ],
       [
        -0.0509,
        0.5899
       ],
       [
        -0.0638,
        0.5888
       ],
       [
        0.023,
        0.6029
       ],
       [
        -0.0139,
        0.6148
       ],
       [
        -0.0581,
        0.6003
       ],
       [
        -0.0441,
        0.6077
       ],
       [
        -0.1546,
        -0.5714
       ],
       [
        -0.567,
        0.8009
       ],
       [
        0.0556,
        0.5945
       ],
       [
        0.0357,
        0.614
       ],
       [
        0.0471,
        0.602
       ],
       [
        -0.0007,
        0.6058
       ],
       [
        0.0296,
        0.6074
       ],
       [
        0.0179,
        0.6111
       ],
       [
        0.0648,
        0.6176
       ],
       [
        -0.1322,
        -0.5865
       ],
       [
        -0.5028,
        0.831
       ]
      ],
      "noPos": 0,
      "visits": 6
     },
     {
      "darts": [
       [
        -0.0604,
        0.8901
       ],
       [
        -0.0643,
        0.2271
       ],
       [
        0.1325,
        0.2946
       ],
       [
        0.0404,
        0.5956
       ],
       [
        0.0666,
        0.7093
       ],
       [
        -0.0449,
        0.7042
       ],
       [
        -0.0473,
        0.5047
       ],
       [
        0.0559,
        0.2687
       ],
       [
        -0.1212,
        0.2835
       ],
       [
        -1.001,
        0.3319
       ],
       [
        -0.4579,
        -0.9397
       ],
       [
        0.5712,
        -0.8637
       ],
       [
        -0.6951,
        0.7835
       ],
       [
        -0.0776,
        1.0481
       ],
       [
        0.0844,
        -1.0349
       ]
      ],
      "noPos": 0,
      "visits": 5
     }
    ],
    "x01": [
     {
      "legs": 2,
      "legsWon": 2,
      "darts": 18,
      "visits": 6,
      "busts": 0,
      "bustRate": 0,
      "highestVisit": 180,
      "avg": 167,
      "first9": 167,
      "checkoutPct": 100,
      "checkoutHits": 2,
      "checkoutAttempts": 2,
      "highestCheckout": 141,
      "bestLeg": 9,
      "bestLegStart": 501,
      "bestLegs": [
       {
        "startScore": 501,
        "legs": 2,
        "best": 9
       }
      ],
      "doubles": [
       {
        "double": 12,
        "hits": 2,
        "attempts": 2
       }
      ],
      "c60": 0,
      "c80": 0,
      "c100": 6
     },
     {
      "legs": 2,
      "legsWon": 0,
      "darts": 15,
      "visits": 5,
      "busts": 0,
      "bustRate": 0,
      "highestVisit": 100,
      "avg": 30.4,
      "first9": 30.4,
      "checkoutPct": null,
      "checkoutHits": 0,
      "checkoutAttempts": 0,
      "highestCheckout": null,
      "bestLeg": null,
      "bestLegStart": 501,
      "bestLegs": [
       {
        "startScore": 501,
        "legs": 2,
        "best": null
       }
      ],
      "doubles": [],
      "c60": 0,
      "c80": 0,
      "c100": 1
     }
    ],
    "totals": null,
    "team": null,
    "checkouts": null,
    "teams": null
   },
   "players": [
    {
     "id": 1,
     "name": "Ania",
     "archived": false,
     "avatar": {
      "kind": "figure",
      "color": "#E0325F",
      "fig": {
       "skin": "#EBC2A4",
       "hair": "long",
       "hairColor": "#8a4b2a",
       "beard": "none",
       "beardColor": "#3a2a22",
       "glasses": "none",
       "earrings": "none",
       "hat": "none",
       "top": "vneck",
       "topColor": "auto"
      }
     }
    },
    {
     "id": 2,
     "name": "Bartek",
     "archived": false,
     "avatar": {
      "kind": "figure",
      "color": "#16B2C9",
      "fig": {
       "skin": "#EBC2A4",
       "hair": "quiff",
       "hairColor": "#3a2a22",
       "beard": "short",
       "beardColor": "#3a2a22",
       "glasses": "none",
       "earrings": "none",
       "hat": "none",
       "top": "hoodie",
       "topColor": "auto"
      }
     }
    },
    {
     "id": 6,
     "name": "Ewa",
     "archived": false,
     "avatar": {
      "kind": "initials",
      "color": null
     }
    },
    {
     "id": 3,
     "name": "Kuba",
     "archived": false,
     "avatar": {
      "kind": "icon",
      "color": "#F5D63D",
      "icon": "crown"
     }
    },
    {
     "id": 5,
     "name": "Maksymilian Wierzbicki",
     "archived": false,
     "avatar": {
      "kind": "figure",
      "color": "#3CCB7F",
      "fig": {
       "skin": "#7B4D33",
       "hair": "afro",
       "hairColor": "#1b1b1f",
       "beard": "none",
       "beardColor": "#3a2a22",
       "glasses": "none",
       "earrings": "none",
       "hat": "headphones",
       "top": "jersey",
       "topColor": "auto"
      }
     }
    },
    {
     "id": 4,
     "name": "Ola",
     "archived": false,
     "avatar": {
      "kind": "figure",
      "color": "#4F8CFF",
      "fig": {
       "skin": "#F6DCC6",
       "hair": "bun",
       "hairColor": "#e0c27a",
       "beard": "none",
       "beardColor": "#3a2a22",
       "glasses": "round",
       "earrings": "none",
       "hat": "none",
       "top": "collar",
       "topColor": "#2B2B33"
      }
     }
    },
    {
     "id": 7,
     "name": "Tomek",
     "archived": false,
     "avatar": {
      "kind": "icon",
      "color": "#FF7A59",
      "icon": "flame"
     }
    },
    {
     "id": 8,
     "name": "Zosia",
     "archived": false,
     "avatar": {
      "kind": "initials",
      "color": "#F472B6"
     }
    }
   ],
   "recentPlayerIds": [
    1,
    2,
    4,
    8,
    6,
    3,
    7
   ],
   "urls": [
    "http://192.168.1.115:3000/",
    "http://172.22.16.1:3000/"
   ],
   "showQr": false,
   "rotateBoardDue": false,
   "boardTest": null,
   "howTo": null,
   "effects": {
    "sounds": true,
    "caller": true,
    "leds": true,
    "master": 80,
    "muted": false,
    "volume": 80,
    "rev": 0
   },
   "quickGames": {
    "solo": [
     {
      "game": "121",
      "options": {
       "visits": 4,
       "refill": false
      }
     },
     null,
     null
    ],
    "multi": [
     {
      "game": "x01",
      "options": {
       "startScore": 501,
       "checkIn": "straight",
       "checkOut": "double",
       "matchMode": {
        "kind": "off"
       },
       "maxRounds": 0
      }
     },
     null,
     null
    ]
   },
   "lang": "en",
   "tournaments": [],
   "tournamentHistory": [],
   "shownTournament": null,
   "summaryTournament": null,
   "you": {
    "clientId": "kiosk",
    "isPilot": true,
    "isLocal": true
   }
  }
 },
 {
  "id": "x01-5",
  "label": "X01 · 5 players",
  "state": {
   "pilot": {
    "clientId": "",
    "deviceName": "Laptop",
    "connected": true
   },
   "board": {
    "address": "192.168.1.50:3180",
    "fake": false,
    "connected": true,
    "version": "0.27.0",
    "detecting": true,
    "lastEvent": null,
    "log": [],
    "frameAt": null,
    "raw": null,
    "takeout": {
     "active": false,
     "since": null
    },
    "busy": null
   },
   "match": {
    "key": "94309114-c61f-4e32-8944-64c092e793b9",
    "game": "x01",
    "options": {
     "startScore": 501,
     "checkIn": "straight",
     "checkOut": "double",
     "matchMode": {
      "kind": "legs",
      "firstTo": 1
     },
     "bullOff": "off",
     "maxRounds": 0
    },
    "description": "X01 · 501 · Double out · First to 1 leg",
    "roster": [
     {
      "playerId": 1,
      "name": "Ania"
     },
     {
      "playerId": 2,
      "name": "Bartek"
     },
     {
      "playerId": 3,
      "name": "Kuba"
     },
     {
      "playerId": 4,
      "name": "Ola"
     },
     {
      "playerId": 5,
      "name": "Maksymilian Wierzbicki"
     }
    ],
    "startedAt": 1797256897660,
    "view": {
     "phase": "throwing",
     "current": 1,
     "thrower": 1,
     "teams": null,
     "set": 1,
     "legNo": 1,
     "scores": [
      261,
      380,
      456,
      380,
      460
     ],
     "legs": [
      0,
      0,
      0,
      0,
      0
     ],
     "sets": [
      0,
      0,
      0,
      0,
      0
     ],
     "checkedIn": [
      true,
      true,
      true,
      true,
      true
     ],
     "visit": {
      "player": 1,
      "darts": [
       {
        "dart": {
         "n": 19,
         "m": 1
        },
        "coords": {
         "x": -0.19336566069926123,
         "y": -0.679984292458441
        },
        "at": 1797256897689
       },
       {
        "dart": {
         "n": 19,
         "m": 1
        },
        "coords": {
         "x": -0.2852653285780208,
         "y": -0.847511030235256
        },
        "at": 1797256897692
       }
      ],
      "total": 38,
      "bust": false,
      "checkout": false,
      "dartsLeft": 1
     },
     "checkout": null,
     "setup": null,
     "lastLeg": null,
     "matchWinner": null,
     "stats": [
      {
       "legAvg": 120,
       "matchAvg": 120,
       "bestVisit": 140,
       "c60": 0,
       "c80": 0,
       "c100": 2,
       "lastVisits": [
        100,
        140
       ],
       "legVisits": [
        100,
        140
       ]
      },
      {
       "legAvg": 72.6,
       "matchAvg": 72.6,
       "bestVisit": 83,
       "c60": 0,
       "c80": 1,
       "c100": 0,
       "lastVisits": [
        83
       ],
       "legVisits": [
        83
       ]
      },
      {
       "legAvg": 45,
       "matchAvg": 45,
       "bestVisit": 45,
       "c60": 0,
       "c80": 0,
       "c100": 0,
       "lastVisits": [
        45
       ],
       "legVisits": [
        45
       ]
      },
      {
       "legAvg": 121,
       "matchAvg": 121,
       "bestVisit": 121,
       "c60": 0,
       "c80": 0,
       "c100": 1,
       "lastVisits": [
        121
       ],
       "legVisits": [
        121
       ]
      },
      {
       "legAvg": 41,
       "matchAvg": 41,
       "bestVisit": 41,
       "c60": 0,
       "c80": 0,
       "c100": 0,
       "lastVisits": [
        41
       ],
       "legVisits": [
        41
       ]
      }
     ],
     "teamStats": [],
     "bullOff": null,
     "order": [
      0,
      1,
      2,
      3,
      4
     ],
     "removed": [
      null,
      null,
      null,
      null,
      null
     ]
    },
    "resumed": false,
    "lastFix": null,
    "record": null,
    "intro": false,
    "newRecord": null,
    "bullTakeout": false,
    "turnPass": 6,
    "tournament": null
   },
   "lastMatch": {
    "id": 100,
    "game": "x01",
    "description": "X01 · 501 · Double out · First to 2 legs",
    "endedAt": 1797256897649,
    "status": "finished",
    "tournament": false,
    "players": [
     {
      "playerId": 1,
      "name": "Ania",
      "value": "2",
      "avg": 167,
      "winner": true,
      "left": false
     },
     {
      "playerId": 2,
      "name": "Bartek",
      "value": "0",
      "avg": 30.4,
      "winner": false,
      "left": false
     }
    ],
    "checkout": "D12",
    "teams": null
   },
   "summary": null,
   "players": [
    {
     "id": 1,
     "name": "Ania",
     "archived": false,
     "avatar": {
      "kind": "figure",
      "color": "#E0325F",
      "fig": {
       "skin": "#EBC2A4",
       "hair": "long",
       "hairColor": "#8a4b2a",
       "beard": "none",
       "beardColor": "#3a2a22",
       "glasses": "none",
       "earrings": "none",
       "hat": "none",
       "top": "vneck",
       "topColor": "auto"
      }
     }
    },
    {
     "id": 2,
     "name": "Bartek",
     "archived": false,
     "avatar": {
      "kind": "figure",
      "color": "#16B2C9",
      "fig": {
       "skin": "#EBC2A4",
       "hair": "quiff",
       "hairColor": "#3a2a22",
       "beard": "short",
       "beardColor": "#3a2a22",
       "glasses": "none",
       "earrings": "none",
       "hat": "none",
       "top": "hoodie",
       "topColor": "auto"
      }
     }
    },
    {
     "id": 6,
     "name": "Ewa",
     "archived": false,
     "avatar": {
      "kind": "initials",
      "color": null
     }
    },
    {
     "id": 3,
     "name": "Kuba",
     "archived": false,
     "avatar": {
      "kind": "icon",
      "color": "#F5D63D",
      "icon": "crown"
     }
    },
    {
     "id": 5,
     "name": "Maksymilian Wierzbicki",
     "archived": false,
     "avatar": {
      "kind": "figure",
      "color": "#3CCB7F",
      "fig": {
       "skin": "#7B4D33",
       "hair": "afro",
       "hairColor": "#1b1b1f",
       "beard": "none",
       "beardColor": "#3a2a22",
       "glasses": "none",
       "earrings": "none",
       "hat": "headphones",
       "top": "jersey",
       "topColor": "auto"
      }
     }
    },
    {
     "id": 4,
     "name": "Ola",
     "archived": false,
     "avatar": {
      "kind": "figure",
      "color": "#4F8CFF",
      "fig": {
       "skin": "#F6DCC6",
       "hair": "bun",
       "hairColor": "#e0c27a",
       "beard": "none",
       "beardColor": "#3a2a22",
       "glasses": "round",
       "earrings": "none",
       "hat": "none",
       "top": "collar",
       "topColor": "#2B2B33"
      }
     }
    },
    {
     "id": 7,
     "name": "Tomek",
     "archived": false,
     "avatar": {
      "kind": "icon",
      "color": "#FF7A59",
      "icon": "flame"
     }
    },
    {
     "id": 8,
     "name": "Zosia",
     "archived": false,
     "avatar": {
      "kind": "initials",
      "color": "#F472B6"
     }
    }
   ],
   "recentPlayerIds": [
    1,
    2,
    4,
    8,
    6,
    3,
    7
   ],
   "urls": [
    "http://192.168.1.115:3000/",
    "http://172.22.16.1:3000/"
   ],
   "showQr": false,
   "rotateBoardDue": false,
   "boardTest": null,
   "howTo": null,
   "effects": {
    "sounds": true,
    "caller": true,
    "leds": true,
    "master": 80,
    "muted": false,
    "volume": 80,
    "rev": 0
   },
   "quickGames": {
    "solo": [
     {
      "game": "121",
      "options": {
       "visits": 4,
       "refill": false
      }
     },
     null,
     null
    ],
    "multi": [
     {
      "game": "x01",
      "options": {
       "startScore": 501,
       "checkIn": "straight",
       "checkOut": "double",
       "matchMode": {
        "kind": "off"
       },
       "maxRounds": 0
      }
     },
     null,
     null
    ]
   },
   "lang": "en",
   "tournaments": [],
   "tournamentHistory": [],
   "shownTournament": null,
   "summaryTournament": null,
   "you": {
    "clientId": "kiosk",
    "isPilot": true,
    "isLocal": true
   }
  }
 },
 {
  "id": "x01-teams",
  "label": "X01 · Teams",
  "state": {
   "pilot": {
    "clientId": "",
    "deviceName": "Laptop",
    "connected": true
   },
   "board": {
    "address": "192.168.1.50:3180",
    "fake": false,
    "connected": true,
    "version": "0.27.0",
    "detecting": true,
    "lastEvent": null,
    "log": [],
    "frameAt": null,
    "raw": null,
    "takeout": {
     "active": false,
     "since": null
    },
    "busy": null
   },
   "match": {
    "key": "5b2a5997-a1dc-447e-aafa-7a9fa3d0f593",
    "game": "x01",
    "options": {
     "startScore": 501,
     "checkIn": "straight",
     "checkOut": "double",
     "matchMode": {
      "kind": "legs",
      "firstTo": 1
     },
     "bullOff": "off",
     "maxRounds": 0,
     "teams": [
      0,
      1,
      0,
      1,
      0
     ]
    },
    "description": "X01 · 501 · Double out · First to 1 leg",
    "roster": [
     {
      "playerId": 1,
      "name": "Ania"
     },
     {
      "playerId": 2,
      "name": "Bartek"
     },
     {
      "playerId": 3,
      "name": "Kuba"
     },
     {
      "playerId": 4,
      "name": "Ola"
     },
     {
      "playerId": 5,
      "name": "Maksymilian Wierzbicki"
     }
    ],
    "startedAt": 1797256897694,
    "view": {
     "phase": "throwing",
     "current": 0,
     "thrower": 4,
     "teams": [
      [
       0,
       2,
       4
      ],
      [
       1,
       3
      ]
     ],
     "set": 1,
     "legNo": 1,
     "scores": [
      81,
      381
     ],
     "legs": [
      0,
      0
     ],
     "sets": [
      0,
      0
     ],
     "checkedIn": [
      true,
      true
     ],
     "visit": {
      "player": 4,
      "darts": [
       {
        "dart": {
         "n": 20,
         "m": 3
        },
        "coords": {
         "x": 0.05493645948564454,
         "y": 0.6108991813958102
        },
        "at": 1797256897716
       }
      ],
      "total": 60,
      "bust": false,
      "checkout": false,
      "dartsLeft": 2
     },
     "checkout": "T19 · D12",
     "setup": null,
     "lastLeg": null,
     "matchWinner": null,
     "stats": [
      {
       "legAvg": 180,
       "matchAvg": 180,
       "bestVisit": 180,
       "c60": 0,
       "c80": 0,
       "c100": 1,
       "lastVisits": [
        180
       ],
       "legVisits": [
        180
       ]
      },
      {
       "legAvg": 60,
       "matchAvg": 60,
       "bestVisit": 60,
       "c60": 1,
       "c80": 0,
       "c100": 0,
       "lastVisits": [
        60
       ],
       "legVisits": [
        60
       ]
      },
      {
       "legAvg": 180,
       "matchAvg": 180,
       "bestVisit": 180,
       "c60": 0,
       "c80": 0,
       "c100": 1,
       "lastVisits": [
        180
       ],
       "legVisits": [
        180
       ]
      },
      {
       "legAvg": 60,
       "matchAvg": 60,
       "bestVisit": 60,
       "c60": 1,
       "c80": 0,
       "c100": 0,
       "lastVisits": [
        60
       ],
       "legVisits": [
        60
       ]
      },
      {
       "legAvg": 180,
       "matchAvg": 180,
       "bestVisit": 0,
       "c60": 0,
       "c80": 0,
       "c100": 0,
       "lastVisits": [],
       "legVisits": []
      }
     ],
     "teamStats": [
      {
       "legAvg": 180,
       "matchAvg": 180
      },
      {
       "legAvg": 60,
       "matchAvg": 60
      }
     ],
     "bullOff": null,
     "order": [
      0,
      1
     ],
     "removed": [
      null,
      null,
      null,
      null,
      null
     ]
    },
    "resumed": false,
    "lastFix": null,
    "record": null,
    "intro": false,
    "newRecord": null,
    "bullTakeout": false,
    "turnPass": 4,
    "tournament": null
   },
   "lastMatch": {
    "id": 100,
    "game": "x01",
    "description": "X01 · 501 · Double out · First to 2 legs",
    "endedAt": 1797256897649,
    "status": "finished",
    "tournament": false,
    "players": [
     {
      "playerId": 1,
      "name": "Ania",
      "value": "2",
      "avg": 167,
      "winner": true,
      "left": false
     },
     {
      "playerId": 2,
      "name": "Bartek",
      "value": "0",
      "avg": 30.4,
      "winner": false,
      "left": false
     }
    ],
    "checkout": "D12",
    "teams": null
   },
   "summary": null,
   "players": [
    {
     "id": 1,
     "name": "Ania",
     "archived": false,
     "avatar": {
      "kind": "figure",
      "color": "#E0325F",
      "fig": {
       "skin": "#EBC2A4",
       "hair": "long",
       "hairColor": "#8a4b2a",
       "beard": "none",
       "beardColor": "#3a2a22",
       "glasses": "none",
       "earrings": "none",
       "hat": "none",
       "top": "vneck",
       "topColor": "auto"
      }
     }
    },
    {
     "id": 2,
     "name": "Bartek",
     "archived": false,
     "avatar": {
      "kind": "figure",
      "color": "#16B2C9",
      "fig": {
       "skin": "#EBC2A4",
       "hair": "quiff",
       "hairColor": "#3a2a22",
       "beard": "short",
       "beardColor": "#3a2a22",
       "glasses": "none",
       "earrings": "none",
       "hat": "none",
       "top": "hoodie",
       "topColor": "auto"
      }
     }
    },
    {
     "id": 6,
     "name": "Ewa",
     "archived": false,
     "avatar": {
      "kind": "initials",
      "color": null
     }
    },
    {
     "id": 3,
     "name": "Kuba",
     "archived": false,
     "avatar": {
      "kind": "icon",
      "color": "#F5D63D",
      "icon": "crown"
     }
    },
    {
     "id": 5,
     "name": "Maksymilian Wierzbicki",
     "archived": false,
     "avatar": {
      "kind": "figure",
      "color": "#3CCB7F",
      "fig": {
       "skin": "#7B4D33",
       "hair": "afro",
       "hairColor": "#1b1b1f",
       "beard": "none",
       "beardColor": "#3a2a22",
       "glasses": "none",
       "earrings": "none",
       "hat": "headphones",
       "top": "jersey",
       "topColor": "auto"
      }
     }
    },
    {
     "id": 4,
     "name": "Ola",
     "archived": false,
     "avatar": {
      "kind": "figure",
      "color": "#4F8CFF",
      "fig": {
       "skin": "#F6DCC6",
       "hair": "bun",
       "hairColor": "#e0c27a",
       "beard": "none",
       "beardColor": "#3a2a22",
       "glasses": "round",
       "earrings": "none",
       "hat": "none",
       "top": "collar",
       "topColor": "#2B2B33"
      }
     }
    },
    {
     "id": 7,
     "name": "Tomek",
     "archived": false,
     "avatar": {
      "kind": "icon",
      "color": "#FF7A59",
      "icon": "flame"
     }
    },
    {
     "id": 8,
     "name": "Zosia",
     "archived": false,
     "avatar": {
      "kind": "initials",
      "color": "#F472B6"
     }
    }
   ],
   "recentPlayerIds": [
    1,
    2,
    4,
    8,
    6,
    3,
    7
   ],
   "urls": [
    "http://192.168.1.115:3000/",
    "http://172.22.16.1:3000/"
   ],
   "showQr": false,
   "rotateBoardDue": false,
   "boardTest": null,
   "howTo": null,
   "effects": {
    "sounds": true,
    "caller": true,
    "leds": true,
    "master": 80,
    "muted": false,
    "volume": 80,
    "rev": 0
   },
   "quickGames": {
    "solo": [
     {
      "game": "121",
      "options": {
       "visits": 4,
       "refill": false
      }
     },
     null,
     null
    ],
    "multi": [
     {
      "game": "x01",
      "options": {
       "startScore": 501,
       "checkIn": "straight",
       "checkOut": "double",
       "matchMode": {
        "kind": "off"
       },
       "maxRounds": 0
      }
     },
     null,
     null
    ]
   },
   "lang": "en",
   "tournaments": [],
   "tournamentHistory": [],
   "shownTournament": null,
   "summaryTournament": null,
   "you": {
    "clientId": "kiosk",
    "isPilot": true,
    "isLocal": true
   }
  }
 },
 {
  "id": "x01-teams-won",
  "label": "X01 · Team won",
  "state": {
   "pilot": {
    "clientId": "",
    "deviceName": "Laptop",
    "connected": true
   },
   "board": {
    "address": "192.168.1.50:3180",
    "fake": false,
    "connected": true,
    "version": "0.27.0",
    "detecting": true,
    "lastEvent": null,
    "log": [],
    "frameAt": null,
    "raw": null,
    "takeout": {
     "active": false,
     "since": null
    },
    "busy": null
   },
   "match": {
    "key": "5b2a5997-a1dc-447e-aafa-7a9fa3d0f593",
    "game": "x01",
    "options": {
     "startScore": 501,
     "checkIn": "straight",
     "checkOut": "double",
     "matchMode": {
      "kind": "legs",
      "firstTo": 1
     },
     "bullOff": "off",
     "maxRounds": 0,
     "teams": [
      0,
      1,
      0,
      1,
      0
     ]
    },
    "description": "X01 · 501 · Double out · First to 1 leg",
    "roster": [
     {
      "playerId": 1,
      "name": "Ania"
     },
     {
      "playerId": 2,
      "name": "Bartek"
     },
     {
      "playerId": 3,
      "name": "Kuba"
     },
     {
      "playerId": 4,
      "name": "Ola"
     },
     {
      "playerId": 5,
      "name": "Maksymilian Wierzbicki"
     }
    ],
    "startedAt": 1797256897694,
    "view": {
     "phase": "matchWon",
     "current": 0,
     "thrower": 4,
     "teams": [
      [
       0,
       2,
       4
      ],
      [
       1,
       3
      ]
     ],
     "set": 1,
     "legNo": 1,
     "scores": [
      0,
      381
     ],
     "legs": [
      1,
      0
     ],
     "sets": [
      0,
      0
     ],
     "checkedIn": [
      true,
      true
     ],
     "visit": {
      "player": 4,
      "darts": [
       {
        "dart": {
         "n": 20,
         "m": 3
        },
        "coords": {
         "x": 0.05493645948564454,
         "y": 0.6108991813958102
        },
        "at": 1797256897716
       },
       {
        "dart": {
         "n": 19,
         "m": 3
        },
        "coords": {
         "x": -0.15044797765668524,
         "y": -0.5990783891896186
        },
        "at": 1797256897717
       },
       {
        "dart": {
         "n": 12,
         "m": 2
        },
        "coords": {
         "x": -0.6369358114188037,
         "y": 0.7496628193117754
        },
        "at": 1797256897718
       }
      ],
      "total": 141,
      "bust": false,
      "checkout": true,
      "dartsLeft": 0
     },
     "checkout": null,
     "setup": null,
     "lastLeg": {
      "winner": 0,
      "checkout": {
       "n": 12,
       "m": 2
      },
      "closer": 4,
      "darts": 9,
      "avg": 167
     },
     "matchWinner": 0,
     "stats": [
      {
       "legAvg": 180,
       "matchAvg": 180,
       "bestVisit": 180,
       "c60": 0,
       "c80": 0,
       "c100": 1,
       "lastVisits": [
        180
       ],
       "legVisits": [
        180
       ]
      },
      {
       "legAvg": 60,
       "matchAvg": 60,
       "bestVisit": 60,
       "c60": 1,
       "c80": 0,
       "c100": 0,
       "lastVisits": [
        60
       ],
       "legVisits": [
        60
       ]
      },
      {
       "legAvg": 180,
       "matchAvg": 180,
       "bestVisit": 180,
       "c60": 0,
       "c80": 0,
       "c100": 1,
       "lastVisits": [
        180
       ],
       "legVisits": [
        180
       ]
      },
      {
       "legAvg": 60,
       "matchAvg": 60,
       "bestVisit": 60,
       "c60": 1,
       "c80": 0,
       "c100": 0,
       "lastVisits": [
        60
       ],
       "legVisits": [
        60
       ]
      },
      {
       "legAvg": 141,
       "matchAvg": 141,
       "bestVisit": 141,
       "c60": 0,
       "c80": 0,
       "c100": 1,
       "lastVisits": [
        141
       ],
       "legVisits": [
        141
       ]
      }
     ],
     "teamStats": [
      {
       "legAvg": 167,
       "matchAvg": 167
      },
      {
       "legAvg": 60,
       "matchAvg": 60
      }
     ],
     "bullOff": null,
     "order": [
      0,
      1
     ],
     "removed": [
      null,
      null,
      null,
      null,
      null
     ]
    },
    "resumed": false,
    "lastFix": null,
    "record": null,
    "intro": false,
    "newRecord": null,
    "bullTakeout": false,
    "turnPass": 4,
    "tournament": null
   },
   "lastMatch": {
    "id": 100,
    "game": "x01",
    "description": "X01 · 501 · Double out · First to 2 legs",
    "endedAt": 1797256897649,
    "status": "finished",
    "tournament": false,
    "players": [
     {
      "playerId": 1,
      "name": "Ania",
      "value": "2",
      "avg": 167,
      "winner": true,
      "left": false
     },
     {
      "playerId": 2,
      "name": "Bartek",
      "value": "0",
      "avg": 30.4,
      "winner": false,
      "left": false
     }
    ],
    "checkout": "D12",
    "teams": null
   },
   "summary": null,
   "players": [
    {
     "id": 1,
     "name": "Ania",
     "archived": false,
     "avatar": {
      "kind": "figure",
      "color": "#E0325F",
      "fig": {
       "skin": "#EBC2A4",
       "hair": "long",
       "hairColor": "#8a4b2a",
       "beard": "none",
       "beardColor": "#3a2a22",
       "glasses": "none",
       "earrings": "none",
       "hat": "none",
       "top": "vneck",
       "topColor": "auto"
      }
     }
    },
    {
     "id": 2,
     "name": "Bartek",
     "archived": false,
     "avatar": {
      "kind": "figure",
      "color": "#16B2C9",
      "fig": {
       "skin": "#EBC2A4",
       "hair": "quiff",
       "hairColor": "#3a2a22",
       "beard": "short",
       "beardColor": "#3a2a22",
       "glasses": "none",
       "earrings": "none",
       "hat": "none",
       "top": "hoodie",
       "topColor": "auto"
      }
     }
    },
    {
     "id": 6,
     "name": "Ewa",
     "archived": false,
     "avatar": {
      "kind": "initials",
      "color": null
     }
    },
    {
     "id": 3,
     "name": "Kuba",
     "archived": false,
     "avatar": {
      "kind": "icon",
      "color": "#F5D63D",
      "icon": "crown"
     }
    },
    {
     "id": 5,
     "name": "Maksymilian Wierzbicki",
     "archived": false,
     "avatar": {
      "kind": "figure",
      "color": "#3CCB7F",
      "fig": {
       "skin": "#7B4D33",
       "hair": "afro",
       "hairColor": "#1b1b1f",
       "beard": "none",
       "beardColor": "#3a2a22",
       "glasses": "none",
       "earrings": "none",
       "hat": "headphones",
       "top": "jersey",
       "topColor": "auto"
      }
     }
    },
    {
     "id": 4,
     "name": "Ola",
     "archived": false,
     "avatar": {
      "kind": "figure",
      "color": "#4F8CFF",
      "fig": {
       "skin": "#F6DCC6",
       "hair": "bun",
       "hairColor": "#e0c27a",
       "beard": "none",
       "beardColor": "#3a2a22",
       "glasses": "round",
       "earrings": "none",
       "hat": "none",
       "top": "collar",
       "topColor": "#2B2B33"
      }
     }
    },
    {
     "id": 7,
     "name": "Tomek",
     "archived": false,
     "avatar": {
      "kind": "icon",
      "color": "#FF7A59",
      "icon": "flame"
     }
    },
    {
     "id": 8,
     "name": "Zosia",
     "archived": false,
     "avatar": {
      "kind": "initials",
      "color": "#F472B6"
     }
    }
   ],
   "recentPlayerIds": [
    1,
    2,
    4,
    8,
    6,
    3,
    7
   ],
   "urls": [
    "http://192.168.1.115:3000/",
    "http://172.22.16.1:3000/"
   ],
   "showQr": false,
   "rotateBoardDue": false,
   "boardTest": null,
   "howTo": null,
   "effects": {
    "sounds": true,
    "caller": true,
    "leds": true,
    "master": 80,
    "muted": false,
    "volume": 80,
    "rev": 0
   },
   "quickGames": {
    "solo": [
     {
      "game": "121",
      "options": {
       "visits": 4,
       "refill": false
      }
     },
     null,
     null
    ],
    "multi": [
     {
      "game": "x01",
      "options": {
       "startScore": 501,
       "checkIn": "straight",
       "checkOut": "double",
       "matchMode": {
        "kind": "off"
       },
       "maxRounds": 0
      }
     },
     null,
     null
    ]
   },
   "lang": "en",
   "tournaments": [],
   "tournamentHistory": [],
   "shownTournament": null,
   "summaryTournament": null,
   "you": {
    "clientId": "kiosk",
    "isPilot": true,
    "isLocal": true
   }
  }
 },
 {
  "id": "summary-teams",
  "label": "Match summary · Teams",
  "state": {
   "pilot": {
    "clientId": "",
    "deviceName": "Laptop",
    "connected": true
   },
   "board": {
    "address": "192.168.1.50:3180",
    "fake": false,
    "connected": true,
    "version": "0.27.0",
    "detecting": true,
    "lastEvent": null,
    "log": [],
    "frameAt": null,
    "raw": null,
    "takeout": {
     "active": false,
     "since": null
    },
    "busy": null
   },
   "match": null,
   "lastMatch": {
    "id": 101,
    "game": "x01",
    "description": "X01 · 501 · Double out · First to 1 leg",
    "endedAt": 1797256897720,
    "status": "finished",
    "tournament": false,
    "players": [
     {
      "playerId": 1,
      "name": "Ania",
      "value": "1",
      "avg": 180,
      "winner": true,
      "left": false
     },
     {
      "playerId": 2,
      "name": "Bartek",
      "value": "0",
      "avg": 60,
      "winner": false,
      "left": false
     },
     {
      "playerId": 3,
      "name": "Kuba",
      "value": "1",
      "avg": 180,
      "winner": true,
      "left": false
     },
     {
      "playerId": 4,
      "name": "Ola",
      "value": "0",
      "avg": 60,
      "winner": false,
      "left": false
     },
     {
      "playerId": 5,
      "name": "Maksymilian Wierzbicki",
      "value": "1",
      "avg": 141,
      "winner": true,
      "left": false
     }
    ],
    "checkout": "D12",
    "teams": [
     [
      0,
      2,
      4
     ],
     [
      1,
      3
     ]
    ]
   },
   "summary": {
    "game": "x01",
    "description": "X01 · 501 · Double out · First to 1 leg",
    "kicker": "WINNER",
    "title": "Ania, Kuba & Maksymilian Wierzbicki",
    "line": "1–0",
    "names": [
     "Ania",
     "Bartek",
     "Kuba",
     "Ola",
     "Maksymilian Wierzbicki"
    ],
    "ids": [
     1,
     2,
     3,
     4,
     5
    ],
    "left": [
     false,
     false,
     false,
     false,
     false
    ],
    "heat": [
     {
      "darts": [
       [
        0.0371,
        0.6077
       ],
       [
        0.0315,
        0.6117
       ],
       [
        -0.0535,
        0.6067
       ]
      ],
      "noPos": 0,
      "visits": 1
     },
     {
      "darts": [
       [
        -0.0228,
        0.376
       ],
       [
        -0.0447,
        0.7334
       ],
       [
        0.0564,
        0.8186
       ]
      ],
      "noPos": 0,
      "visits": 1
     },
     {
      "darts": [
       [
        0.0532,
        0.5949
       ],
       [
        0.0248,
        0.5906
       ],
       [
        0.0387,
        0.6016
       ]
      ],
      "noPos": 0,
      "visits": 1
     },
     {
      "darts": [
       [
        -0.0747,
        0.8569
       ],
       [
        0.0562,
        0.7894
       ],
       [
        0.0296,
        0.4623
       ]
      ],
      "noPos": 0,
      "visits": 1
     },
     {
      "darts": [
       [
        0.0549,
        0.6109
       ],
       [
        -0.1504,
        -0.5991
       ],
       [
        -0.6369,
        0.7497
       ]
      ],
      "noPos": 0,
      "visits": 1
     }
    ],
    "x01": [
     {
      "legs": 0,
      "legsWon": 1,
      "darts": 3,
      "visits": 1,
      "busts": 0,
      "bustRate": 0,
      "highestVisit": 180,
      "avg": 180,
      "first9": null,
      "checkoutPct": null,
      "checkoutHits": 0,
      "checkoutAttempts": 0,
      "highestCheckout": null,
      "bestLeg": null,
      "bestLegStart": null,
      "bestLegs": [],
      "doubles": [],
      "c60": 0,
      "c80": 0,
      "c100": 1
     },
     {
      "legs": 0,
      "legsWon": 0,
      "darts": 3,
      "visits": 1,
      "busts": 0,
      "bustRate": 0,
      "highestVisit": 60,
      "avg": 60,
      "first9": null,
      "checkoutPct": null,
      "checkoutHits": 0,
      "checkoutAttempts": 0,
      "highestCheckout": null,
      "bestLeg": null,
      "bestLegStart": null,
      "bestLegs": [],
      "doubles": [],
      "c60": 1,
      "c80": 0,
      "c100": 0
     },
     {
      "legs": 0,
      "legsWon": 1,
      "darts": 3,
      "visits": 1,
      "busts": 0,
      "bustRate": 0,
      "highestVisit": 180,
      "avg": 180,
      "first9": null,
      "checkoutPct": null,
      "checkoutHits": 0,
      "checkoutAttempts": 0,
      "highestCheckout": null,
      "bestLeg": null,
      "bestLegStart": null,
      "bestLegs": [],
      "doubles": [],
      "c60": 0,
      "c80": 0,
      "c100": 1
     },
     {
      "legs": 0,
      "legsWon": 0,
      "darts": 3,
      "visits": 1,
      "busts": 0,
      "bustRate": 0,
      "highestVisit": 60,
      "avg": 60,
      "first9": null,
      "checkoutPct": null,
      "checkoutHits": 0,
      "checkoutAttempts": 0,
      "highestCheckout": null,
      "bestLeg": null,
      "bestLegStart": null,
      "bestLegs": [],
      "doubles": [],
      "c60": 1,
      "c80": 0,
      "c100": 0
     },
     {
      "legs": 0,
      "legsWon": 1,
      "darts": 3,
      "visits": 1,
      "busts": 0,
      "bustRate": 0,
      "highestVisit": 141,
      "avg": 141,
      "first9": null,
      "checkoutPct": 100,
      "checkoutHits": 1,
      "checkoutAttempts": 1,
      "highestCheckout": 141,
      "bestLeg": null,
      "bestLegStart": null,
      "bestLegs": [],
      "doubles": [
       {
        "double": 12,
        "hits": 1,
        "attempts": 1
       }
      ],
      "c60": 0,
      "c80": 0,
      "c100": 1
     }
    ],
    "totals": null,
    "team": null,
    "checkouts": null,
    "teams": {
     "names": [
      "Ania, Kuba & Maksymilian Wierzbicki",
      "Bartek & Ola"
     ],
     "x01": [
      {
       "legs": 1,
       "legsWon": 1,
       "darts": 9,
       "visits": 3,
       "busts": 0,
       "bustRate": 0,
       "highestVisit": 180,
       "avg": 167,
       "first9": 167,
       "checkoutPct": 100,
       "checkoutHits": 1,
       "checkoutAttempts": 1,
       "highestCheckout": 141,
       "bestLeg": 9,
       "bestLegStart": 501,
       "bestLegs": [
        {
         "startScore": 501,
         "legs": 1,
         "best": 9
        }
       ],
       "doubles": [
        {
         "double": 12,
         "hits": 1,
         "attempts": 1
        }
       ],
       "c60": 0,
       "c80": 0,
       "c100": 3
      },
      {
       "legs": 1,
       "legsWon": 0,
       "darts": 6,
       "visits": 2,
       "busts": 0,
       "bustRate": 0,
       "highestVisit": 60,
       "avg": 60,
       "first9": 60,
       "checkoutPct": null,
       "checkoutHits": 0,
       "checkoutAttempts": 0,
       "highestCheckout": null,
       "bestLeg": null,
       "bestLegStart": 501,
       "bestLegs": [
        {
         "startScore": 501,
         "legs": 1,
         "best": null
        }
       ],
       "doubles": [],
       "c60": 2,
       "c80": 0,
       "c100": 0
      }
     ],
     "totals": null
    }
   },
   "players": [
    {
     "id": 1,
     "name": "Ania",
     "archived": false,
     "avatar": {
      "kind": "figure",
      "color": "#E0325F",
      "fig": {
       "skin": "#EBC2A4",
       "hair": "long",
       "hairColor": "#8a4b2a",
       "beard": "none",
       "beardColor": "#3a2a22",
       "glasses": "none",
       "earrings": "none",
       "hat": "none",
       "top": "vneck",
       "topColor": "auto"
      }
     }
    },
    {
     "id": 2,
     "name": "Bartek",
     "archived": false,
     "avatar": {
      "kind": "figure",
      "color": "#16B2C9",
      "fig": {
       "skin": "#EBC2A4",
       "hair": "quiff",
       "hairColor": "#3a2a22",
       "beard": "short",
       "beardColor": "#3a2a22",
       "glasses": "none",
       "earrings": "none",
       "hat": "none",
       "top": "hoodie",
       "topColor": "auto"
      }
     }
    },
    {
     "id": 6,
     "name": "Ewa",
     "archived": false,
     "avatar": {
      "kind": "initials",
      "color": null
     }
    },
    {
     "id": 3,
     "name": "Kuba",
     "archived": false,
     "avatar": {
      "kind": "icon",
      "color": "#F5D63D",
      "icon": "crown"
     }
    },
    {
     "id": 5,
     "name": "Maksymilian Wierzbicki",
     "archived": false,
     "avatar": {
      "kind": "figure",
      "color": "#3CCB7F",
      "fig": {
       "skin": "#7B4D33",
       "hair": "afro",
       "hairColor": "#1b1b1f",
       "beard": "none",
       "beardColor": "#3a2a22",
       "glasses": "none",
       "earrings": "none",
       "hat": "headphones",
       "top": "jersey",
       "topColor": "auto"
      }
     }
    },
    {
     "id": 4,
     "name": "Ola",
     "archived": false,
     "avatar": {
      "kind": "figure",
      "color": "#4F8CFF",
      "fig": {
       "skin": "#F6DCC6",
       "hair": "bun",
       "hairColor": "#e0c27a",
       "beard": "none",
       "beardColor": "#3a2a22",
       "glasses": "round",
       "earrings": "none",
       "hat": "none",
       "top": "collar",
       "topColor": "#2B2B33"
      }
     }
    },
    {
     "id": 7,
     "name": "Tomek",
     "archived": false,
     "avatar": {
      "kind": "icon",
      "color": "#FF7A59",
      "icon": "flame"
     }
    },
    {
     "id": 8,
     "name": "Zosia",
     "archived": false,
     "avatar": {
      "kind": "initials",
      "color": "#F472B6"
     }
    }
   ],
   "recentPlayerIds": [
    1,
    2,
    3,
    4,
    5,
    8,
    6,
    7
   ],
   "urls": [
    "http://192.168.1.115:3000/",
    "http://172.22.16.1:3000/"
   ],
   "showQr": false,
   "rotateBoardDue": false,
   "boardTest": null,
   "howTo": null,
   "effects": {
    "sounds": true,
    "caller": true,
    "leds": true,
    "master": 80,
    "muted": false,
    "volume": 80,
    "rev": 0
   },
   "quickGames": {
    "solo": [
     {
      "game": "121",
      "options": {
       "visits": 4,
       "refill": false
      }
     },
     null,
     null
    ],
    "multi": [
     {
      "game": "x01",
      "options": {
       "startScore": 501,
       "checkIn": "straight",
       "checkOut": "double",
       "matchMode": {
        "kind": "off"
       },
       "maxRounds": 0
      }
     },
     null,
     null
    ]
   },
   "lang": "en",
   "tournaments": [],
   "tournamentHistory": [],
   "shownTournament": null,
   "summaryTournament": null,
   "you": {
    "clientId": "kiosk",
    "isPilot": true,
    "isLocal": true
   }
  }
 },
 {
  "id": "cricket-teams",
  "label": "Cricket · Teams",
  "state": {
   "pilot": {
    "clientId": "",
    "deviceName": "Laptop",
    "connected": true
   },
   "board": {
    "address": "192.168.1.50:3180",
    "fake": false,
    "connected": true,
    "version": "0.27.0",
    "detecting": true,
    "lastEvent": null,
    "log": [],
    "frameAt": null,
    "raw": null,
    "takeout": {
     "active": false,
     "since": null
    },
    "busy": null
   },
   "match": {
    "key": "8b97b977-0055-4477-a69e-40b040d4907d",
    "game": "cricket",
    "options": {
     "mode": "standard",
     "bullOff": "off",
     "sectors": "classic",
     "teams": [
      0,
      1,
      0,
      1
     ]
    },
    "description": "Cricket · Standard",
    "roster": [
     {
      "playerId": 1,
      "name": "Ania"
     },
     {
      "playerId": 2,
      "name": "Bartek"
     },
     {
      "playerId": 3,
      "name": "Kuba"
     },
     {
      "playerId": 4,
      "name": "Ola"
     }
    ],
    "startedAt": 1797256897732,
    "view": {
     "teams": [
      [
       0,
       2
      ],
      [
       1,
       3
      ]
     ],
     "thrower": 0,
     "removed": [
      null,
      null,
      null,
      null
     ],
     "bullOff": null,
     "order": [
      0,
      1
     ],
     "phase": "throwing",
     "current": 0,
     "visit": {
      "player": 0,
      "darts": [
       {
        "dart": {
         "n": 16,
         "m": 1
        },
        "coords": {
         "x": -0.6898654902292565,
         "y": -0.4776421497095992
        },
        "at": 1797256897763
       }
      ],
      "dartsLeft": 2,
      "good": [
       true
      ],
      "verdict": null,
      "bust": false,
      "checkout": false
     },
     "winners": [],
     "hero": {
      "big": "79",
      "caption": "Points",
      "note": "MPR 4.50"
     },
     "rows": [
      {
       "value": "79",
       "meta": "MPR 4.71",
       "out": false
      },
      {
       "value": "0",
       "meta": "MPR 3.00",
       "out": false
      }
     ],
     "result": "",
     "scores": [
      null,
      null,
      null,
      null
     ],
     "stats": [
      {
       "darts": 4,
       "marks": 6,
       "points": 79,
       "closed": 2,
       "bestVisit": 5
      },
      {
       "darts": 3,
       "marks": 2,
       "points": 0,
       "closed": 1,
       "bestVisit": 2
      },
      {
       "darts": 3,
       "marks": 5,
       "points": 79,
       "closed": 2,
       "bestVisit": 5
      },
      {
       "darts": 3,
       "marks": 4,
       "points": 0,
       "closed": 1,
       "bestVisit": 4
      }
     ],
     "sectors": [
      20,
      19,
      18,
      17,
      16,
      15,
      25
     ],
     "marks": [
      [
       3,
       3,
       0,
       0,
       1,
       0,
       0
      ],
      [
       0,
       0,
       2,
       3,
       0,
       1,
       0
      ]
     ],
     "points": [
      79,
      0
     ],
     "dead": [
      false,
      false,
      false,
      false,
      false,
      false,
      false
     ],
     "solo": false,
     "visitMarks": 1
    },
    "resumed": false,
    "lastFix": null,
    "record": null,
    "intro": false,
    "newRecord": null,
    "bullTakeout": false,
    "turnPass": 4,
    "tournament": null
   },
   "lastMatch": {
    "id": 101,
    "game": "x01",
    "description": "X01 · 501 · Double out · First to 1 leg",
    "endedAt": 1797256897720,
    "status": "finished",
    "tournament": false,
    "players": [
     {
      "playerId": 1,
      "name": "Ania",
      "value": "1",
      "avg": 180,
      "winner": true,
      "left": false
     },
     {
      "playerId": 2,
      "name": "Bartek",
      "value": "0",
      "avg": 60,
      "winner": false,
      "left": false
     },
     {
      "playerId": 3,
      "name": "Kuba",
      "value": "1",
      "avg": 180,
      "winner": true,
      "left": false
     },
     {
      "playerId": 4,
      "name": "Ola",
      "value": "0",
      "avg": 60,
      "winner": false,
      "left": false
     },
     {
      "playerId": 5,
      "name": "Maksymilian Wierzbicki",
      "value": "1",
      "avg": 141,
      "winner": true,
      "left": false
     }
    ],
    "checkout": "D12",
    "teams": [
     [
      0,
      2,
      4
     ],
     [
      1,
      3
     ]
    ]
   },
   "summary": null,
   "players": [
    {
     "id": 1,
     "name": "Ania",
     "archived": false,
     "avatar": {
      "kind": "figure",
      "color": "#E0325F",
      "fig": {
       "skin": "#EBC2A4",
       "hair": "long",
       "hairColor": "#8a4b2a",
       "beard": "none",
       "beardColor": "#3a2a22",
       "glasses": "none",
       "earrings": "none",
       "hat": "none",
       "top": "vneck",
       "topColor": "auto"
      }
     }
    },
    {
     "id": 2,
     "name": "Bartek",
     "archived": false,
     "avatar": {
      "kind": "figure",
      "color": "#16B2C9",
      "fig": {
       "skin": "#EBC2A4",
       "hair": "quiff",
       "hairColor": "#3a2a22",
       "beard": "short",
       "beardColor": "#3a2a22",
       "glasses": "none",
       "earrings": "none",
       "hat": "none",
       "top": "hoodie",
       "topColor": "auto"
      }
     }
    },
    {
     "id": 6,
     "name": "Ewa",
     "archived": false,
     "avatar": {
      "kind": "initials",
      "color": null
     }
    },
    {
     "id": 3,
     "name": "Kuba",
     "archived": false,
     "avatar": {
      "kind": "icon",
      "color": "#F5D63D",
      "icon": "crown"
     }
    },
    {
     "id": 5,
     "name": "Maksymilian Wierzbicki",
     "archived": false,
     "avatar": {
      "kind": "figure",
      "color": "#3CCB7F",
      "fig": {
       "skin": "#7B4D33",
       "hair": "afro",
       "hairColor": "#1b1b1f",
       "beard": "none",
       "beardColor": "#3a2a22",
       "glasses": "none",
       "earrings": "none",
       "hat": "headphones",
       "top": "jersey",
       "topColor": "auto"
      }
     }
    },
    {
     "id": 4,
     "name": "Ola",
     "archived": false,
     "avatar": {
      "kind": "figure",
      "color": "#4F8CFF",
      "fig": {
       "skin": "#F6DCC6",
       "hair": "bun",
       "hairColor": "#e0c27a",
       "beard": "none",
       "beardColor": "#3a2a22",
       "glasses": "round",
       "earrings": "none",
       "hat": "none",
       "top": "collar",
       "topColor": "#2B2B33"
      }
     }
    },
    {
     "id": 7,
     "name": "Tomek",
     "archived": false,
     "avatar": {
      "kind": "icon",
      "color": "#FF7A59",
      "icon": "flame"
     }
    },
    {
     "id": 8,
     "name": "Zosia",
     "archived": false,
     "avatar": {
      "kind": "initials",
      "color": "#F472B6"
     }
    }
   ],
   "recentPlayerIds": [
    1,
    2,
    3,
    4,
    5,
    8,
    6,
    7
   ],
   "urls": [
    "http://192.168.1.115:3000/",
    "http://172.22.16.1:3000/"
   ],
   "showQr": false,
   "rotateBoardDue": false,
   "boardTest": null,
   "howTo": null,
   "effects": {
    "sounds": true,
    "caller": true,
    "leds": true,
    "master": 80,
    "muted": false,
    "volume": 80,
    "rev": 0
   },
   "quickGames": {
    "solo": [
     {
      "game": "121",
      "options": {
       "visits": 4,
       "refill": false
      }
     },
     null,
     null
    ],
    "multi": [
     {
      "game": "x01",
      "options": {
       "startScore": 501,
       "checkIn": "straight",
       "checkOut": "double",
       "matchMode": {
        "kind": "off"
       },
       "maxRounds": 0
      }
     },
     null,
     null
    ]
   },
   "lang": "en",
   "tournaments": [],
   "tournamentHistory": [],
   "shownTournament": null,
   "summaryTournament": null,
   "you": {
    "clientId": "kiosk",
    "isPilot": true,
    "isLocal": true
   }
  }
 },
 {
  "id": "bulloff-takeout",
  "label": "Bull-off · Take out",
  "state": {
   "pilot": {
    "clientId": "",
    "deviceName": "Laptop",
    "connected": true
   },
   "board": {
    "address": "192.168.1.50:3180",
    "fake": false,
    "connected": true,
    "version": "0.27.0",
    "detecting": true,
    "lastEvent": null,
    "log": [],
    "frameAt": null,
    "raw": null,
    "takeout": {
     "active": false,
     "since": null
    },
    "busy": null
   },
   "match": {
    "key": "34f825cf-45ee-4d55-84bc-6789614b2b00",
    "game": "x01",
    "options": {
     "startScore": 501,
     "checkIn": "straight",
     "checkOut": "double",
     "matchMode": {
      "kind": "legs",
      "firstTo": 1
     },
     "bullOff": "closest",
     "maxRounds": 0
    },
    "description": "X01 · 501 · Double out · First to 1 leg",
    "roster": [
     {
      "playerId": 2,
      "name": "Bartek"
     },
     {
      "playerId": 1,
      "name": "Ania"
     },
     {
      "playerId": 3,
      "name": "Kuba"
     }
    ],
    "startedAt": 1797256897766,
    "view": {
     "phase": "bulloff",
     "current": 0,
     "thrower": 1,
     "teams": null,
     "set": 1,
     "legNo": 1,
     "scores": [
      501,
      501,
      501
     ],
     "legs": [
      0,
      0,
      0
     ],
     "sets": [
      0,
      0,
      0
     ],
     "checkedIn": [
      true,
      true,
      true
     ],
     "visit": {
      "player": 0,
      "darts": [],
      "total": 0,
      "bust": false,
      "checkout": false,
      "dartsLeft": 3
     },
     "checkout": null,
     "setup": null,
     "lastLeg": null,
     "matchWinner": null,
     "stats": [
      {
       "legAvg": null,
       "matchAvg": null,
       "bestVisit": 0,
       "c60": 0,
       "c80": 0,
       "c100": 0,
       "lastVisits": [],
       "legVisits": []
      },
      {
       "legAvg": null,
       "matchAvg": null,
       "bestVisit": 0,
       "c60": 0,
       "c80": 0,
       "c100": 0,
       "lastVisits": [],
       "legVisits": []
      },
      {
       "legAvg": null,
       "matchAvg": null,
       "bestVisit": 0,
       "c60": 0,
       "c80": 0,
       "c100": 0,
       "lastVisits": [],
       "legVisits": []
      }
     ],
     "teamStats": [],
     "bullOff": {
      "rule": "closest",
      "throws": [
       {
        "dart": {
         "n": 25,
         "m": 1
        },
        "coords": {
         "x": 0.04537324303669689,
         "y": -0.05407372539663374
        },
        "at": 1797256897767,
        "player": 0,
        "round": 0,
        "mm": 12
       }
      ],
      "contenders": [
       0,
       1,
       2
      ],
      "round": 0,
      "next": 1,
      "winner": null,
      "order": null,
      "field": [
       0,
       1,
       2
      ]
     },
     "order": null,
     "removed": [
      null,
      null,
      null
     ]
    },
    "resumed": false,
    "lastFix": null,
    "record": null,
    "intro": false,
    "newRecord": null,
    "bullTakeout": true,
    "turnPass": 0,
    "tournament": null
   },
   "lastMatch": {
    "id": 101,
    "game": "x01",
    "description": "X01 · 501 · Double out · First to 1 leg",
    "endedAt": 1797256897720,
    "status": "finished",
    "tournament": false,
    "players": [
     {
      "playerId": 1,
      "name": "Ania",
      "value": "1",
      "avg": 180,
      "winner": true,
      "left": false
     },
     {
      "playerId": 2,
      "name": "Bartek",
      "value": "0",
      "avg": 60,
      "winner": false,
      "left": false
     },
     {
      "playerId": 3,
      "name": "Kuba",
      "value": "1",
      "avg": 180,
      "winner": true,
      "left": false
     },
     {
      "playerId": 4,
      "name": "Ola",
      "value": "0",
      "avg": 60,
      "winner": false,
      "left": false
     },
     {
      "playerId": 5,
      "name": "Maksymilian Wierzbicki",
      "value": "1",
      "avg": 141,
      "winner": true,
      "left": false
     }
    ],
    "checkout": "D12",
    "teams": [
     [
      0,
      2,
      4
     ],
     [
      1,
      3
     ]
    ]
   },
   "summary": null,
   "players": [
    {
     "id": 1,
     "name": "Ania",
     "archived": false,
     "avatar": {
      "kind": "figure",
      "color": "#E0325F",
      "fig": {
       "skin": "#EBC2A4",
       "hair": "long",
       "hairColor": "#8a4b2a",
       "beard": "none",
       "beardColor": "#3a2a22",
       "glasses": "none",
       "earrings": "none",
       "hat": "none",
       "top": "vneck",
       "topColor": "auto"
      }
     }
    },
    {
     "id": 2,
     "name": "Bartek",
     "archived": false,
     "avatar": {
      "kind": "figure",
      "color": "#16B2C9",
      "fig": {
       "skin": "#EBC2A4",
       "hair": "quiff",
       "hairColor": "#3a2a22",
       "beard": "short",
       "beardColor": "#3a2a22",
       "glasses": "none",
       "earrings": "none",
       "hat": "none",
       "top": "hoodie",
       "topColor": "auto"
      }
     }
    },
    {
     "id": 6,
     "name": "Ewa",
     "archived": false,
     "avatar": {
      "kind": "initials",
      "color": null
     }
    },
    {
     "id": 3,
     "name": "Kuba",
     "archived": false,
     "avatar": {
      "kind": "icon",
      "color": "#F5D63D",
      "icon": "crown"
     }
    },
    {
     "id": 5,
     "name": "Maksymilian Wierzbicki",
     "archived": false,
     "avatar": {
      "kind": "figure",
      "color": "#3CCB7F",
      "fig": {
       "skin": "#7B4D33",
       "hair": "afro",
       "hairColor": "#1b1b1f",
       "beard": "none",
       "beardColor": "#3a2a22",
       "glasses": "none",
       "earrings": "none",
       "hat": "headphones",
       "top": "jersey",
       "topColor": "auto"
      }
     }
    },
    {
     "id": 4,
     "name": "Ola",
     "archived": false,
     "avatar": {
      "kind": "figure",
      "color": "#4F8CFF",
      "fig": {
       "skin": "#F6DCC6",
       "hair": "bun",
       "hairColor": "#e0c27a",
       "beard": "none",
       "beardColor": "#3a2a22",
       "glasses": "round",
       "earrings": "none",
       "hat": "none",
       "top": "collar",
       "topColor": "#2B2B33"
      }
     }
    },
    {
     "id": 7,
     "name": "Tomek",
     "archived": false,
     "avatar": {
      "kind": "icon",
      "color": "#FF7A59",
      "icon": "flame"
     }
    },
    {
     "id": 8,
     "name": "Zosia",
     "archived": false,
     "avatar": {
      "kind": "initials",
      "color": "#F472B6"
     }
    }
   ],
   "recentPlayerIds": [
    1,
    2,
    3,
    4,
    5,
    8,
    6,
    7
   ],
   "urls": [
    "http://192.168.1.115:3000/",
    "http://172.22.16.1:3000/"
   ],
   "showQr": false,
   "rotateBoardDue": false,
   "boardTest": null,
   "howTo": null,
   "effects": {
    "sounds": true,
    "caller": true,
    "leds": true,
    "master": 80,
    "muted": false,
    "volume": 80,
    "rev": 0
   },
   "quickGames": {
    "solo": [
     {
      "game": "121",
      "options": {
       "visits": 4,
       "refill": false
      }
     },
     null,
     null
    ],
    "multi": [
     {
      "game": "x01",
      "options": {
       "startScore": 501,
       "checkIn": "straight",
       "checkOut": "double",
       "matchMode": {
        "kind": "off"
       },
       "maxRounds": 0
      }
     },
     null,
     null
    ]
   },
   "lang": "en",
   "tournaments": [],
   "tournamentHistory": [],
   "shownTournament": null,
   "summaryTournament": null,
   "you": {
    "clientId": "kiosk",
    "isPilot": true,
    "isLocal": true
   }
  }
 },
 {
  "id": "bulloff",
  "label": "Bull-off · Throwing",
  "state": {
   "pilot": {
    "clientId": "",
    "deviceName": "Laptop",
    "connected": true
   },
   "board": {
    "address": "192.168.1.50:3180",
    "fake": false,
    "connected": true,
    "version": "0.27.0",
    "detecting": true,
    "lastEvent": null,
    "log": [],
    "frameAt": null,
    "raw": null,
    "takeout": {
     "active": false,
     "since": null
    },
    "busy": null
   },
   "match": {
    "key": "34f825cf-45ee-4d55-84bc-6789614b2b00",
    "game": "x01",
    "options": {
     "startScore": 501,
     "checkIn": "straight",
     "checkOut": "double",
     "matchMode": {
      "kind": "legs",
      "firstTo": 1
     },
     "bullOff": "closest",
     "maxRounds": 0
    },
    "description": "X01 · 501 · Double out · First to 1 leg",
    "roster": [
     {
      "playerId": 2,
      "name": "Bartek"
     },
     {
      "playerId": 1,
      "name": "Ania"
     },
     {
      "playerId": 3,
      "name": "Kuba"
     }
    ],
    "startedAt": 1797256897766,
    "view": {
     "phase": "bulloff",
     "current": 0,
     "thrower": 2,
     "teams": null,
     "set": 1,
     "legNo": 1,
     "scores": [
      501,
      501,
      501
     ],
     "legs": [
      0,
      0,
      0
     ],
     "sets": [
      0,
      0,
      0
     ],
     "checkedIn": [
      true,
      true,
      true
     ],
     "visit": {
      "player": 0,
      "darts": [],
      "total": 0,
      "bust": false,
      "checkout": false,
      "dartsLeft": 3
     },
     "checkout": null,
     "setup": null,
     "lastLeg": null,
     "matchWinner": null,
     "stats": [
      {
       "legAvg": null,
       "matchAvg": null,
       "bestVisit": 0,
       "c60": 0,
       "c80": 0,
       "c100": 0,
       "lastVisits": [],
       "legVisits": []
      },
      {
       "legAvg": null,
       "matchAvg": null,
       "bestVisit": 0,
       "c60": 0,
       "c80": 0,
       "c100": 0,
       "lastVisits": [],
       "legVisits": []
      },
      {
       "legAvg": null,
       "matchAvg": null,
       "bestVisit": 0,
       "c60": 0,
       "c80": 0,
       "c100": 0,
       "lastVisits": [],
       "legVisits": []
      }
     ],
     "teamStats": [],
     "bullOff": {
      "rule": "closest",
      "throws": [
       {
        "dart": {
         "n": 25,
         "m": 1
        },
        "coords": {
         "x": 0.04537324303669689,
         "y": -0.05407372539663374
        },
        "at": 1797256897767,
        "player": 0,
        "round": 0,
        "mm": 12
       },
       {
        "dart": {
         "n": 19,
         "m": 1
        },
        "coords": {
         "x": -0.062368379077033693,
         "y": 0.17135571320213625
        },
        "at": 1797256897771,
        "player": 1,
        "round": 0,
        "mm": 31
       }
      ],
      "contenders": [
       0,
       1,
       2
      ],
      "round": 0,
      "next": 2,
      "winner": null,
      "order": null,
      "field": [
       0,
       1,
       2
      ]
     },
     "order": null,
     "removed": [
      null,
      null,
      null
     ]
    },
    "resumed": false,
    "lastFix": null,
    "record": null,
    "intro": false,
    "newRecord": null,
    "bullTakeout": false,
    "turnPass": 0,
    "tournament": null
   },
   "lastMatch": {
    "id": 101,
    "game": "x01",
    "description": "X01 · 501 · Double out · First to 1 leg",
    "endedAt": 1797256897720,
    "status": "finished",
    "tournament": false,
    "players": [
     {
      "playerId": 1,
      "name": "Ania",
      "value": "1",
      "avg": 180,
      "winner": true,
      "left": false
     },
     {
      "playerId": 2,
      "name": "Bartek",
      "value": "0",
      "avg": 60,
      "winner": false,
      "left": false
     },
     {
      "playerId": 3,
      "name": "Kuba",
      "value": "1",
      "avg": 180,
      "winner": true,
      "left": false
     },
     {
      "playerId": 4,
      "name": "Ola",
      "value": "0",
      "avg": 60,
      "winner": false,
      "left": false
     },
     {
      "playerId": 5,
      "name": "Maksymilian Wierzbicki",
      "value": "1",
      "avg": 141,
      "winner": true,
      "left": false
     }
    ],
    "checkout": "D12",
    "teams": [
     [
      0,
      2,
      4
     ],
     [
      1,
      3
     ]
    ]
   },
   "summary": null,
   "players": [
    {
     "id": 1,
     "name": "Ania",
     "archived": false,
     "avatar": {
      "kind": "figure",
      "color": "#E0325F",
      "fig": {
       "skin": "#EBC2A4",
       "hair": "long",
       "hairColor": "#8a4b2a",
       "beard": "none",
       "beardColor": "#3a2a22",
       "glasses": "none",
       "earrings": "none",
       "hat": "none",
       "top": "vneck",
       "topColor": "auto"
      }
     }
    },
    {
     "id": 2,
     "name": "Bartek",
     "archived": false,
     "avatar": {
      "kind": "figure",
      "color": "#16B2C9",
      "fig": {
       "skin": "#EBC2A4",
       "hair": "quiff",
       "hairColor": "#3a2a22",
       "beard": "short",
       "beardColor": "#3a2a22",
       "glasses": "none",
       "earrings": "none",
       "hat": "none",
       "top": "hoodie",
       "topColor": "auto"
      }
     }
    },
    {
     "id": 6,
     "name": "Ewa",
     "archived": false,
     "avatar": {
      "kind": "initials",
      "color": null
     }
    },
    {
     "id": 3,
     "name": "Kuba",
     "archived": false,
     "avatar": {
      "kind": "icon",
      "color": "#F5D63D",
      "icon": "crown"
     }
    },
    {
     "id": 5,
     "name": "Maksymilian Wierzbicki",
     "archived": false,
     "avatar": {
      "kind": "figure",
      "color": "#3CCB7F",
      "fig": {
       "skin": "#7B4D33",
       "hair": "afro",
       "hairColor": "#1b1b1f",
       "beard": "none",
       "beardColor": "#3a2a22",
       "glasses": "none",
       "earrings": "none",
       "hat": "headphones",
       "top": "jersey",
       "topColor": "auto"
      }
     }
    },
    {
     "id": 4,
     "name": "Ola",
     "archived": false,
     "avatar": {
      "kind": "figure",
      "color": "#4F8CFF",
      "fig": {
       "skin": "#F6DCC6",
       "hair": "bun",
       "hairColor": "#e0c27a",
       "beard": "none",
       "beardColor": "#3a2a22",
       "glasses": "round",
       "earrings": "none",
       "hat": "none",
       "top": "collar",
       "topColor": "#2B2B33"
      }
     }
    },
    {
     "id": 7,
     "name": "Tomek",
     "archived": false,
     "avatar": {
      "kind": "icon",
      "color": "#FF7A59",
      "icon": "flame"
     }
    },
    {
     "id": 8,
     "name": "Zosia",
     "archived": false,
     "avatar": {
      "kind": "initials",
      "color": "#F472B6"
     }
    }
   ],
   "recentPlayerIds": [
    1,
    2,
    3,
    4,
    5,
    8,
    6,
    7
   ],
   "urls": [
    "http://192.168.1.115:3000/",
    "http://172.22.16.1:3000/"
   ],
   "showQr": false,
   "rotateBoardDue": false,
   "boardTest": null,
   "howTo": null,
   "effects": {
    "sounds": true,
    "caller": true,
    "leds": true,
    "master": 80,
    "muted": false,
    "volume": 80,
    "rev": 0
   },
   "quickGames": {
    "solo": [
     {
      "game": "121",
      "options": {
       "visits": 4,
       "refill": false
      }
     },
     null,
     null
    ],
    "multi": [
     {
      "game": "x01",
      "options": {
       "startScore": 501,
       "checkIn": "straight",
       "checkOut": "double",
       "matchMode": {
        "kind": "off"
       },
       "maxRounds": 0
      }
     },
     null,
     null
    ]
   },
   "lang": "en",
   "tournaments": [],
   "tournamentHistory": [],
   "shownTournament": null,
   "summaryTournament": null,
   "you": {
    "clientId": "kiosk",
    "isPilot": true,
    "isLocal": true
   }
  }
 },
 {
  "id": "bulloff-tie",
  "label": "Bull-off · Tie",
  "state": {
   "pilot": {
    "clientId": "",
    "deviceName": "Laptop",
    "connected": true
   },
   "board": {
    "address": "192.168.1.50:3180",
    "fake": false,
    "connected": true,
    "version": "0.27.0",
    "detecting": true,
    "lastEvent": null,
    "log": [],
    "frameAt": null,
    "raw": null,
    "takeout": {
     "active": false,
     "since": null
    },
    "busy": null
   },
   "match": {
    "key": "34f825cf-45ee-4d55-84bc-6789614b2b00",
    "game": "x01",
    "options": {
     "startScore": 501,
     "checkIn": "straight",
     "checkOut": "double",
     "matchMode": {
      "kind": "legs",
      "firstTo": 1
     },
     "bullOff": "closest",
     "maxRounds": 0
    },
    "description": "X01 · 501 · Double out · First to 1 leg",
    "roster": [
     {
      "playerId": 2,
      "name": "Bartek"
     },
     {
      "playerId": 1,
      "name": "Ania"
     },
     {
      "playerId": 3,
      "name": "Kuba"
     }
    ],
    "startedAt": 1797256897766,
    "view": {
     "phase": "bulloff",
     "current": 0,
     "thrower": 2,
     "teams": null,
     "set": 1,
     "legNo": 1,
     "scores": [
      501,
      501,
      501
     ],
     "legs": [
      0,
      0,
      0
     ],
     "sets": [
      0,
      0,
      0
     ],
     "checkedIn": [
      true,
      true,
      true
     ],
     "visit": {
      "player": 0,
      "darts": [],
      "total": 0,
      "bust": false,
      "checkout": false,
      "dartsLeft": 3
     },
     "checkout": null,
     "setup": null,
     "lastLeg": null,
     "matchWinner": null,
     "stats": [
      {
       "legAvg": null,
       "matchAvg": null,
       "bestVisit": 0,
       "c60": 0,
       "c80": 0,
       "c100": 0,
       "lastVisits": [],
       "legVisits": []
      },
      {
       "legAvg": null,
       "matchAvg": null,
       "bestVisit": 0,
       "c60": 0,
       "c80": 0,
       "c100": 0,
       "lastVisits": [],
       "legVisits": []
      },
      {
       "legAvg": null,
       "matchAvg": null,
       "bestVisit": 0,
       "c60": 0,
       "c80": 0,
       "c100": 0,
       "lastVisits": [],
       "legVisits": []
      }
     ],
     "teamStats": [],
     "bullOff": {
      "rule": "closest",
      "throws": [
       {
        "dart": {
         "n": 25,
         "m": 1
        },
        "coords": {
         "x": 0.04537324303669689,
         "y": -0.05407372539663374
        },
        "at": 1797256897767,
        "player": 0,
        "round": 0,
        "mm": 12
       },
       {
        "dart": {
         "n": 19,
         "m": 1
        },
        "coords": {
         "x": -0.062368379077033693,
         "y": 0.17135571320213625
        },
        "at": 1797256897771,
        "player": 1,
        "round": 0,
        "mm": 31
       },
       {
        "dart": {
         "n": 25,
         "m": 1
        },
        "coords": {
         "x": -0.07131973913518906,
         "y": -0.0411764705882353
        },
        "at": 1797256897774,
        "player": 2,
        "round": 0,
        "mm": 14.000000000000002
       }
      ],
      "contenders": [
       2,
       0
      ],
      "round": 1,
      "next": 2,
      "winner": null,
      "order": null,
      "field": [
       0,
       1,
       2
      ]
     },
     "order": null,
     "removed": [
      null,
      null,
      null
     ]
    },
    "resumed": false,
    "lastFix": null,
    "record": null,
    "intro": false,
    "newRecord": null,
    "bullTakeout": true,
    "turnPass": 0,
    "tournament": null
   },
   "lastMatch": {
    "id": 101,
    "game": "x01",
    "description": "X01 · 501 · Double out · First to 1 leg",
    "endedAt": 1797256897720,
    "status": "finished",
    "tournament": false,
    "players": [
     {
      "playerId": 1,
      "name": "Ania",
      "value": "1",
      "avg": 180,
      "winner": true,
      "left": false
     },
     {
      "playerId": 2,
      "name": "Bartek",
      "value": "0",
      "avg": 60,
      "winner": false,
      "left": false
     },
     {
      "playerId": 3,
      "name": "Kuba",
      "value": "1",
      "avg": 180,
      "winner": true,
      "left": false
     },
     {
      "playerId": 4,
      "name": "Ola",
      "value": "0",
      "avg": 60,
      "winner": false,
      "left": false
     },
     {
      "playerId": 5,
      "name": "Maksymilian Wierzbicki",
      "value": "1",
      "avg": 141,
      "winner": true,
      "left": false
     }
    ],
    "checkout": "D12",
    "teams": [
     [
      0,
      2,
      4
     ],
     [
      1,
      3
     ]
    ]
   },
   "summary": null,
   "players": [
    {
     "id": 1,
     "name": "Ania",
     "archived": false,
     "avatar": {
      "kind": "figure",
      "color": "#E0325F",
      "fig": {
       "skin": "#EBC2A4",
       "hair": "long",
       "hairColor": "#8a4b2a",
       "beard": "none",
       "beardColor": "#3a2a22",
       "glasses": "none",
       "earrings": "none",
       "hat": "none",
       "top": "vneck",
       "topColor": "auto"
      }
     }
    },
    {
     "id": 2,
     "name": "Bartek",
     "archived": false,
     "avatar": {
      "kind": "figure",
      "color": "#16B2C9",
      "fig": {
       "skin": "#EBC2A4",
       "hair": "quiff",
       "hairColor": "#3a2a22",
       "beard": "short",
       "beardColor": "#3a2a22",
       "glasses": "none",
       "earrings": "none",
       "hat": "none",
       "top": "hoodie",
       "topColor": "auto"
      }
     }
    },
    {
     "id": 6,
     "name": "Ewa",
     "archived": false,
     "avatar": {
      "kind": "initials",
      "color": null
     }
    },
    {
     "id": 3,
     "name": "Kuba",
     "archived": false,
     "avatar": {
      "kind": "icon",
      "color": "#F5D63D",
      "icon": "crown"
     }
    },
    {
     "id": 5,
     "name": "Maksymilian Wierzbicki",
     "archived": false,
     "avatar": {
      "kind": "figure",
      "color": "#3CCB7F",
      "fig": {
       "skin": "#7B4D33",
       "hair": "afro",
       "hairColor": "#1b1b1f",
       "beard": "none",
       "beardColor": "#3a2a22",
       "glasses": "none",
       "earrings": "none",
       "hat": "headphones",
       "top": "jersey",
       "topColor": "auto"
      }
     }
    },
    {
     "id": 4,
     "name": "Ola",
     "archived": false,
     "avatar": {
      "kind": "figure",
      "color": "#4F8CFF",
      "fig": {
       "skin": "#F6DCC6",
       "hair": "bun",
       "hairColor": "#e0c27a",
       "beard": "none",
       "beardColor": "#3a2a22",
       "glasses": "round",
       "earrings": "none",
       "hat": "none",
       "top": "collar",
       "topColor": "#2B2B33"
      }
     }
    },
    {
     "id": 7,
     "name": "Tomek",
     "archived": false,
     "avatar": {
      "kind": "icon",
      "color": "#FF7A59",
      "icon": "flame"
     }
    },
    {
     "id": 8,
     "name": "Zosia",
     "archived": false,
     "avatar": {
      "kind": "initials",
      "color": "#F472B6"
     }
    }
   ],
   "recentPlayerIds": [
    1,
    2,
    3,
    4,
    5,
    8,
    6,
    7
   ],
   "urls": [
    "http://192.168.1.115:3000/",
    "http://172.22.16.1:3000/"
   ],
   "showQr": false,
   "rotateBoardDue": false,
   "boardTest": null,
   "howTo": null,
   "effects": {
    "sounds": true,
    "caller": true,
    "leds": true,
    "master": 80,
    "muted": false,
    "volume": 80,
    "rev": 0
   },
   "quickGames": {
    "solo": [
     {
      "game": "121",
      "options": {
       "visits": 4,
       "refill": false
      }
     },
     null,
     null
    ],
    "multi": [
     {
      "game": "x01",
      "options": {
       "startScore": 501,
       "checkIn": "straight",
       "checkOut": "double",
       "matchMode": {
        "kind": "off"
       },
       "maxRounds": 0
      }
     },
     null,
     null
    ]
   },
   "lang": "en",
   "tournaments": [],
   "tournamentHistory": [],
   "shownTournament": null,
   "summaryTournament": null,
   "you": {
    "clientId": "kiosk",
    "isPilot": true,
    "isLocal": true
   }
  }
 },
 {
  "id": "bulloff-rethrow",
  "label": "Bull-off · Rethrow",
  "state": {
   "pilot": {
    "clientId": "",
    "deviceName": "Laptop",
    "connected": true
   },
   "board": {
    "address": "192.168.1.50:3180",
    "fake": false,
    "connected": true,
    "version": "0.27.0",
    "detecting": true,
    "lastEvent": null,
    "log": [],
    "frameAt": null,
    "raw": null,
    "takeout": {
     "active": false,
     "since": null
    },
    "busy": null
   },
   "match": {
    "key": "34f825cf-45ee-4d55-84bc-6789614b2b00",
    "game": "x01",
    "options": {
     "startScore": 501,
     "checkIn": "straight",
     "checkOut": "double",
     "matchMode": {
      "kind": "legs",
      "firstTo": 1
     },
     "bullOff": "closest",
     "maxRounds": 0
    },
    "description": "X01 · 501 · Double out · First to 1 leg",
    "roster": [
     {
      "playerId": 2,
      "name": "Bartek"
     },
     {
      "playerId": 1,
      "name": "Ania"
     },
     {
      "playerId": 3,
      "name": "Kuba"
     }
    ],
    "startedAt": 1797256897766,
    "view": {
     "phase": "bulloff",
     "current": 0,
     "thrower": 2,
     "teams": null,
     "set": 1,
     "legNo": 1,
     "scores": [
      501,
      501,
      501
     ],
     "legs": [
      0,
      0,
      0
     ],
     "sets": [
      0,
      0,
      0
     ],
     "checkedIn": [
      true,
      true,
      true
     ],
     "visit": {
      "player": 0,
      "darts": [],
      "total": 0,
      "bust": false,
      "checkout": false,
      "dartsLeft": 3
     },
     "checkout": null,
     "setup": null,
     "lastLeg": null,
     "matchWinner": null,
     "stats": [
      {
       "legAvg": null,
       "matchAvg": null,
       "bestVisit": 0,
       "c60": 0,
       "c80": 0,
       "c100": 0,
       "lastVisits": [],
       "legVisits": []
      },
      {
       "legAvg": null,
       "matchAvg": null,
       "bestVisit": 0,
       "c60": 0,
       "c80": 0,
       "c100": 0,
       "lastVisits": [],
       "legVisits": []
      },
      {
       "legAvg": null,
       "matchAvg": null,
       "bestVisit": 0,
       "c60": 0,
       "c80": 0,
       "c100": 0,
       "lastVisits": [],
       "legVisits": []
      }
     ],
     "teamStats": [],
     "bullOff": {
      "rule": "closest",
      "throws": [
       {
        "dart": {
         "n": 25,
         "m": 1
        },
        "coords": {
         "x": 0.04537324303669689,
         "y": -0.05407372539663374
        },
        "at": 1797256897767,
        "player": 0,
        "round": 0,
        "mm": 12
       },
       {
        "dart": {
         "n": 19,
         "m": 1
        },
        "coords": {
         "x": -0.062368379077033693,
         "y": 0.17135571320213625
        },
        "at": 1797256897771,
        "player": 1,
        "round": 0,
        "mm": 31
       },
       {
        "dart": {
         "n": 25,
         "m": 1
        },
        "coords": {
         "x": -0.07131973913518906,
         "y": -0.0411764705882353
        },
        "at": 1797256897774,
        "player": 2,
        "round": 0,
        "mm": 14.000000000000002
       }
      ],
      "contenders": [
       2,
       0
      ],
      "round": 1,
      "next": 2,
      "winner": null,
      "order": null,
      "field": [
       0,
       1,
       2
      ]
     },
     "order": null,
     "removed": [
      null,
      null,
      null
     ]
    },
    "resumed": false,
    "lastFix": null,
    "record": null,
    "intro": false,
    "newRecord": null,
    "bullTakeout": false,
    "turnPass": 0,
    "tournament": null
   },
   "lastMatch": {
    "id": 101,
    "game": "x01",
    "description": "X01 · 501 · Double out · First to 1 leg",
    "endedAt": 1797256897720,
    "status": "finished",
    "tournament": false,
    "players": [
     {
      "playerId": 1,
      "name": "Ania",
      "value": "1",
      "avg": 180,
      "winner": true,
      "left": false
     },
     {
      "playerId": 2,
      "name": "Bartek",
      "value": "0",
      "avg": 60,
      "winner": false,
      "left": false
     },
     {
      "playerId": 3,
      "name": "Kuba",
      "value": "1",
      "avg": 180,
      "winner": true,
      "left": false
     },
     {
      "playerId": 4,
      "name": "Ola",
      "value": "0",
      "avg": 60,
      "winner": false,
      "left": false
     },
     {
      "playerId": 5,
      "name": "Maksymilian Wierzbicki",
      "value": "1",
      "avg": 141,
      "winner": true,
      "left": false
     }
    ],
    "checkout": "D12",
    "teams": [
     [
      0,
      2,
      4
     ],
     [
      1,
      3
     ]
    ]
   },
   "summary": null,
   "players": [
    {
     "id": 1,
     "name": "Ania",
     "archived": false,
     "avatar": {
      "kind": "figure",
      "color": "#E0325F",
      "fig": {
       "skin": "#EBC2A4",
       "hair": "long",
       "hairColor": "#8a4b2a",
       "beard": "none",
       "beardColor": "#3a2a22",
       "glasses": "none",
       "earrings": "none",
       "hat": "none",
       "top": "vneck",
       "topColor": "auto"
      }
     }
    },
    {
     "id": 2,
     "name": "Bartek",
     "archived": false,
     "avatar": {
      "kind": "figure",
      "color": "#16B2C9",
      "fig": {
       "skin": "#EBC2A4",
       "hair": "quiff",
       "hairColor": "#3a2a22",
       "beard": "short",
       "beardColor": "#3a2a22",
       "glasses": "none",
       "earrings": "none",
       "hat": "none",
       "top": "hoodie",
       "topColor": "auto"
      }
     }
    },
    {
     "id": 6,
     "name": "Ewa",
     "archived": false,
     "avatar": {
      "kind": "initials",
      "color": null
     }
    },
    {
     "id": 3,
     "name": "Kuba",
     "archived": false,
     "avatar": {
      "kind": "icon",
      "color": "#F5D63D",
      "icon": "crown"
     }
    },
    {
     "id": 5,
     "name": "Maksymilian Wierzbicki",
     "archived": false,
     "avatar": {
      "kind": "figure",
      "color": "#3CCB7F",
      "fig": {
       "skin": "#7B4D33",
       "hair": "afro",
       "hairColor": "#1b1b1f",
       "beard": "none",
       "beardColor": "#3a2a22",
       "glasses": "none",
       "earrings": "none",
       "hat": "headphones",
       "top": "jersey",
       "topColor": "auto"
      }
     }
    },
    {
     "id": 4,
     "name": "Ola",
     "archived": false,
     "avatar": {
      "kind": "figure",
      "color": "#4F8CFF",
      "fig": {
       "skin": "#F6DCC6",
       "hair": "bun",
       "hairColor": "#e0c27a",
       "beard": "none",
       "beardColor": "#3a2a22",
       "glasses": "round",
       "earrings": "none",
       "hat": "none",
       "top": "collar",
       "topColor": "#2B2B33"
      }
     }
    },
    {
     "id": 7,
     "name": "Tomek",
     "archived": false,
     "avatar": {
      "kind": "icon",
      "color": "#FF7A59",
      "icon": "flame"
     }
    },
    {
     "id": 8,
     "name": "Zosia",
     "archived": false,
     "avatar": {
      "kind": "initials",
      "color": "#F472B6"
     }
    }
   ],
   "recentPlayerIds": [
    1,
    2,
    3,
    4,
    5,
    8,
    6,
    7
   ],
   "urls": [
    "http://192.168.1.115:3000/",
    "http://172.22.16.1:3000/"
   ],
   "showQr": false,
   "rotateBoardDue": false,
   "boardTest": null,
   "howTo": null,
   "effects": {
    "sounds": true,
    "caller": true,
    "leds": true,
    "master": 80,
    "muted": false,
    "volume": 80,
    "rev": 0
   },
   "quickGames": {
    "solo": [
     {
      "game": "121",
      "options": {
       "visits": 4,
       "refill": false
      }
     },
     null,
     null
    ],
    "multi": [
     {
      "game": "x01",
      "options": {
       "startScore": 501,
       "checkIn": "straight",
       "checkOut": "double",
       "matchMode": {
        "kind": "off"
       },
       "maxRounds": 0
      }
     },
     null,
     null
    ]
   },
   "lang": "en",
   "tournaments": [],
   "tournamentHistory": [],
   "shownTournament": null,
   "summaryTournament": null,
   "you": {
    "clientId": "kiosk",
    "isPilot": true,
    "isLocal": true
   }
  }
 },
 {
  "id": "bulloff-won",
  "label": "Bull-off · Decided",
  "state": {
   "pilot": {
    "clientId": "",
    "deviceName": "Laptop",
    "connected": true
   },
   "board": {
    "address": "192.168.1.50:3180",
    "fake": false,
    "connected": true,
    "version": "0.27.0",
    "detecting": true,
    "lastEvent": null,
    "log": [],
    "frameAt": null,
    "raw": null,
    "takeout": {
     "active": false,
     "since": null
    },
    "busy": null
   },
   "match": {
    "key": "34f825cf-45ee-4d55-84bc-6789614b2b00",
    "game": "x01",
    "options": {
     "startScore": 501,
     "checkIn": "straight",
     "checkOut": "double",
     "matchMode": {
      "kind": "legs",
      "firstTo": 1
     },
     "bullOff": "closest",
     "maxRounds": 0
    },
    "description": "X01 · 501 · Double out · First to 1 leg",
    "roster": [
     {
      "playerId": 2,
      "name": "Bartek"
     },
     {
      "playerId": 1,
      "name": "Ania"
     },
     {
      "playerId": 3,
      "name": "Kuba"
     }
    ],
    "startedAt": 1797256897766,
    "view": {
     "phase": "throwing",
     "current": 0,
     "thrower": 0,
     "teams": null,
     "set": 1,
     "legNo": 1,
     "scores": [
      501,
      501,
      501
     ],
     "legs": [
      0,
      0,
      0
     ],
     "sets": [
      0,
      0,
      0
     ],
     "checkedIn": [
      true,
      true,
      true
     ],
     "visit": {
      "player": 0,
      "darts": [],
      "total": 0,
      "bust": false,
      "checkout": false,
      "dartsLeft": 3
     },
     "checkout": null,
     "setup": null,
     "lastLeg": null,
     "matchWinner": null,
     "stats": [
      {
       "legAvg": null,
       "matchAvg": null,
       "bestVisit": 0,
       "c60": 0,
       "c80": 0,
       "c100": 0,
       "lastVisits": [],
       "legVisits": []
      },
      {
       "legAvg": null,
       "matchAvg": null,
       "bestVisit": 0,
       "c60": 0,
       "c80": 0,
       "c100": 0,
       "lastVisits": [],
       "legVisits": []
      },
      {
       "legAvg": null,
       "matchAvg": null,
       "bestVisit": 0,
       "c60": 0,
       "c80": 0,
       "c100": 0,
       "lastVisits": [],
       "legVisits": []
      }
     ],
     "teamStats": [],
     "bullOff": {
      "rule": "closest",
      "throws": [
       {
        "dart": {
         "n": 25,
         "m": 1
        },
        "coords": {
         "x": 0.04537324303669689,
         "y": -0.05407372539663374
        },
        "at": 1797256897767,
        "player": 0,
        "round": 0,
        "mm": 12
       },
       {
        "dart": {
         "n": 19,
         "m": 1
        },
        "coords": {
         "x": -0.062368379077033693,
         "y": 0.17135571320213625
        },
        "at": 1797256897771,
        "player": 1,
        "round": 0,
        "mm": 31
       },
       {
        "dart": {
         "n": 25,
         "m": 1
        },
        "coords": {
         "x": -0.07131973913518906,
         "y": -0.0411764705882353
        },
        "at": 1797256897774,
        "player": 2,
        "round": 0,
        "mm": 14.000000000000002
       },
       {
        "dart": {
         "n": 15,
         "m": 1
        },
        "coords": {
         "x": 0.11207387578386854,
         "y": 0.06470588235294115
        },
        "at": 1797256897776,
        "player": 2,
        "round": 1,
        "mm": 22.000000000000004
       },
       {
        "dart": {
         "n": 25,
         "m": 2
        },
        "coords": {
         "x": 0.02037706832433973,
         "y": -0.011764705882352944
        },
        "at": 1797256897779,
        "player": 0,
        "round": 1,
        "mm": 4
       }
      ],
      "contenders": [
       2,
       0
      ],
      "round": 1,
      "next": null,
      "winner": 0,
      "order": [
       0,
       2,
       1
      ],
      "field": [
       0,
       1,
       2
      ]
     },
     "order": [
      0,
      2,
      1
     ],
     "removed": [
      null,
      null,
      null
     ]
    },
    "resumed": false,
    "lastFix": null,
    "record": null,
    "intro": false,
    "newRecord": null,
    "bullTakeout": true,
    "turnPass": 0,
    "tournament": null
   },
   "lastMatch": {
    "id": 101,
    "game": "x01",
    "description": "X01 · 501 · Double out · First to 1 leg",
    "endedAt": 1797256897720,
    "status": "finished",
    "tournament": false,
    "players": [
     {
      "playerId": 1,
      "name": "Ania",
      "value": "1",
      "avg": 180,
      "winner": true,
      "left": false
     },
     {
      "playerId": 2,
      "name": "Bartek",
      "value": "0",
      "avg": 60,
      "winner": false,
      "left": false
     },
     {
      "playerId": 3,
      "name": "Kuba",
      "value": "1",
      "avg": 180,
      "winner": true,
      "left": false
     },
     {
      "playerId": 4,
      "name": "Ola",
      "value": "0",
      "avg": 60,
      "winner": false,
      "left": false
     },
     {
      "playerId": 5,
      "name": "Maksymilian Wierzbicki",
      "value": "1",
      "avg": 141,
      "winner": true,
      "left": false
     }
    ],
    "checkout": "D12",
    "teams": [
     [
      0,
      2,
      4
     ],
     [
      1,
      3
     ]
    ]
   },
   "summary": null,
   "players": [
    {
     "id": 1,
     "name": "Ania",
     "archived": false,
     "avatar": {
      "kind": "figure",
      "color": "#E0325F",
      "fig": {
       "skin": "#EBC2A4",
       "hair": "long",
       "hairColor": "#8a4b2a",
       "beard": "none",
       "beardColor": "#3a2a22",
       "glasses": "none",
       "earrings": "none",
       "hat": "none",
       "top": "vneck",
       "topColor": "auto"
      }
     }
    },
    {
     "id": 2,
     "name": "Bartek",
     "archived": false,
     "avatar": {
      "kind": "figure",
      "color": "#16B2C9",
      "fig": {
       "skin": "#EBC2A4",
       "hair": "quiff",
       "hairColor": "#3a2a22",
       "beard": "short",
       "beardColor": "#3a2a22",
       "glasses": "none",
       "earrings": "none",
       "hat": "none",
       "top": "hoodie",
       "topColor": "auto"
      }
     }
    },
    {
     "id": 6,
     "name": "Ewa",
     "archived": false,
     "avatar": {
      "kind": "initials",
      "color": null
     }
    },
    {
     "id": 3,
     "name": "Kuba",
     "archived": false,
     "avatar": {
      "kind": "icon",
      "color": "#F5D63D",
      "icon": "crown"
     }
    },
    {
     "id": 5,
     "name": "Maksymilian Wierzbicki",
     "archived": false,
     "avatar": {
      "kind": "figure",
      "color": "#3CCB7F",
      "fig": {
       "skin": "#7B4D33",
       "hair": "afro",
       "hairColor": "#1b1b1f",
       "beard": "none",
       "beardColor": "#3a2a22",
       "glasses": "none",
       "earrings": "none",
       "hat": "headphones",
       "top": "jersey",
       "topColor": "auto"
      }
     }
    },
    {
     "id": 4,
     "name": "Ola",
     "archived": false,
     "avatar": {
      "kind": "figure",
      "color": "#4F8CFF",
      "fig": {
       "skin": "#F6DCC6",
       "hair": "bun",
       "hairColor": "#e0c27a",
       "beard": "none",
       "beardColor": "#3a2a22",
       "glasses": "round",
       "earrings": "none",
       "hat": "none",
       "top": "collar",
       "topColor": "#2B2B33"
      }
     }
    },
    {
     "id": 7,
     "name": "Tomek",
     "archived": false,
     "avatar": {
      "kind": "icon",
      "color": "#FF7A59",
      "icon": "flame"
     }
    },
    {
     "id": 8,
     "name": "Zosia",
     "archived": false,
     "avatar": {
      "kind": "initials",
      "color": "#F472B6"
     }
    }
   ],
   "recentPlayerIds": [
    1,
    2,
    3,
    4,
    5,
    8,
    6,
    7
   ],
   "urls": [
    "http://192.168.1.115:3000/",
    "http://172.22.16.1:3000/"
   ],
   "showQr": false,
   "rotateBoardDue": false,
   "boardTest": null,
   "howTo": null,
   "effects": {
    "sounds": true,
    "caller": true,
    "leds": true,
    "master": 80,
    "muted": false,
    "volume": 80,
    "rev": 0
   },
   "quickGames": {
    "solo": [
     {
      "game": "121",
      "options": {
       "visits": 4,
       "refill": false
      }
     },
     null,
     null
    ],
    "multi": [
     {
      "game": "x01",
      "options": {
       "startScore": 501,
       "checkIn": "straight",
       "checkOut": "double",
       "matchMode": {
        "kind": "off"
       },
       "maxRounds": 0
      }
     },
     null,
     null
    ]
   },
   "lang": "en",
   "tournaments": [],
   "tournamentHistory": [],
   "shownTournament": null,
   "summaryTournament": null,
   "you": {
    "clientId": "kiosk",
    "isPilot": true,
    "isLocal": true
   }
  }
 },
 {
  "id": "atc-intro",
  "label": "Record screen",
  "state": {
   "pilot": {
    "clientId": "",
    "deviceName": "Laptop",
    "connected": true
   },
   "board": {
    "address": "192.168.1.50:3180",
    "fake": false,
    "connected": true,
    "version": "0.27.0",
    "detecting": true,
    "lastEvent": null,
    "log": [],
    "frameAt": null,
    "raw": null,
    "takeout": {
     "active": false,
     "since": null
    },
    "busy": null
   },
   "match": {
    "key": "7042ab77-02d3-48b6-8fa8-5ded064f19a1",
    "game": "atc",
    "options": {
     "order": "numeric",
     "target": "any",
     "skips": true,
     "coop": false,
     "bullOff": "off"
    },
    "description": "ATC · Any · 1–20 · Skips",
    "roster": [
     {
      "playerId": 3,
      "name": "Kuba"
     },
     {
      "playerId": 4,
      "name": "Ola"
     }
    ],
    "startedAt": 1797256897780,
    "view": {
     "removed": [
      null,
      null
     ],
     "bullOff": null,
     "order": [
      0,
      1
     ],
     "phase": "throwing",
     "current": 0,
     "visit": {
      "player": 0,
      "darts": [],
      "dartsLeft": 3,
      "good": [],
      "verdict": null,
      "bust": false,
      "checkout": false
     },
     "winners": [],
     "result": "",
     "scores": [
      null,
      null
     ],
     "stats": [
      {
       "darts": 0,
       "hits": 0
      },
      {
       "darts": 0,
       "hits": 0
      }
     ],
     "teamDarts": null,
     "hero": {
      "big": "1",
      "caption": "Target",
      "note": "0 / 21 · 0 darts"
     },
     "rows": [
      {
       "value": "1",
       "meta": "0 / 21 · 0 darts",
       "out": false
      },
      {
       "value": "1",
       "meta": "0 / 21 · 0 darts",
       "out": false
      }
     ],
     "targets": [
      1,
      2,
      3,
      4,
      5,
      6,
      7,
      8,
      9,
      10,
      11,
      12,
      13,
      14,
      15,
      16,
      17,
      18,
      19,
      20,
      25
     ],
     "progress": [
      0,
      0
     ]
    },
    "resumed": false,
    "lastFix": null,
    "record": {
     "label": "ATC · Any · Skips",
     "value": "21 darts",
     "raw": 21,
     "by": "Ania",
     "at": 1797256897292,
     "better": "lower",
     "coop": false,
     "personal": [
      null,
      {
       "raw": 30,
       "value": "30 darts",
       "by": "Ola",
       "at": 1797256897441,
       "place": 5
      }
     ],
     "team": null,
     "top": [
      {
       "raw": 21,
       "value": "21 darts",
       "by": "Ania",
       "at": 1797256897292,
       "place": 1
      },
      {
       "raw": 24,
       "value": "24 darts",
       "by": "Ewa",
       "at": 1794772897168,
       "place": 2
      },
      {
       "raw": 24,
       "value": "24 darts",
       "by": "Bartek",
       "at": 1797256897367,
       "place": 3
      },
      {
       "raw": 27,
       "value": "27 darts",
       "by": "Zosia",
       "at": 1794794497168,
       "place": 4
      },
      {
       "raw": 30,
       "value": "30 darts",
       "by": "Ola",
       "at": 1797256897441,
       "place": 5
      }
     ]
    },
    "intro": true,
    "newRecord": null,
    "bullTakeout": false,
    "turnPass": 0,
    "tournament": null
   },
   "lastMatch": {
    "id": 101,
    "game": "x01",
    "description": "X01 · 501 · Double out · First to 1 leg",
    "endedAt": 1797256897720,
    "status": "finished",
    "tournament": false,
    "players": [
     {
      "playerId": 1,
      "name": "Ania",
      "value": "1",
      "avg": 180,
      "winner": true,
      "left": false
     },
     {
      "playerId": 2,
      "name": "Bartek",
      "value": "0",
      "avg": 60,
      "winner": false,
      "left": false
     },
     {
      "playerId": 3,
      "name": "Kuba",
      "value": "1",
      "avg": 180,
      "winner": true,
      "left": false
     },
     {
      "playerId": 4,
      "name": "Ola",
      "value": "0",
      "avg": 60,
      "winner": false,
      "left": false
     },
     {
      "playerId": 5,
      "name": "Maksymilian Wierzbicki",
      "value": "1",
      "avg": 141,
      "winner": true,
      "left": false
     }
    ],
    "checkout": "D12",
    "teams": [
     [
      0,
      2,
      4
     ],
     [
      1,
      3
     ]
    ]
   },
   "summary": null,
   "players": [
    {
     "id": 1,
     "name": "Ania",
     "archived": false,
     "avatar": {
      "kind": "figure",
      "color": "#E0325F",
      "fig": {
       "skin": "#EBC2A4",
       "hair": "long",
       "hairColor": "#8a4b2a",
       "beard": "none",
       "beardColor": "#3a2a22",
       "glasses": "none",
       "earrings": "none",
       "hat": "none",
       "top": "vneck",
       "topColor": "auto"
      }
     }
    },
    {
     "id": 2,
     "name": "Bartek",
     "archived": false,
     "avatar": {
      "kind": "figure",
      "color": "#16B2C9",
      "fig": {
       "skin": "#EBC2A4",
       "hair": "quiff",
       "hairColor": "#3a2a22",
       "beard": "short",
       "beardColor": "#3a2a22",
       "glasses": "none",
       "earrings": "none",
       "hat": "none",
       "top": "hoodie",
       "topColor": "auto"
      }
     }
    },
    {
     "id": 6,
     "name": "Ewa",
     "archived": false,
     "avatar": {
      "kind": "initials",
      "color": null
     }
    },
    {
     "id": 3,
     "name": "Kuba",
     "archived": false,
     "avatar": {
      "kind": "icon",
      "color": "#F5D63D",
      "icon": "crown"
     }
    },
    {
     "id": 5,
     "name": "Maksymilian Wierzbicki",
     "archived": false,
     "avatar": {
      "kind": "figure",
      "color": "#3CCB7F",
      "fig": {
       "skin": "#7B4D33",
       "hair": "afro",
       "hairColor": "#1b1b1f",
       "beard": "none",
       "beardColor": "#3a2a22",
       "glasses": "none",
       "earrings": "none",
       "hat": "headphones",
       "top": "jersey",
       "topColor": "auto"
      }
     }
    },
    {
     "id": 4,
     "name": "Ola",
     "archived": false,
     "avatar": {
      "kind": "figure",
      "color": "#4F8CFF",
      "fig": {
       "skin": "#F6DCC6",
       "hair": "bun",
       "hairColor": "#e0c27a",
       "beard": "none",
       "beardColor": "#3a2a22",
       "glasses": "round",
       "earrings": "none",
       "hat": "none",
       "top": "collar",
       "topColor": "#2B2B33"
      }
     }
    },
    {
     "id": 7,
     "name": "Tomek",
     "archived": false,
     "avatar": {
      "kind": "icon",
      "color": "#FF7A59",
      "icon": "flame"
     }
    },
    {
     "id": 8,
     "name": "Zosia",
     "archived": false,
     "avatar": {
      "kind": "initials",
      "color": "#F472B6"
     }
    }
   ],
   "recentPlayerIds": [
    1,
    2,
    3,
    4,
    5,
    8,
    6,
    7
   ],
   "urls": [
    "http://192.168.1.115:3000/",
    "http://172.22.16.1:3000/"
   ],
   "showQr": false,
   "rotateBoardDue": false,
   "boardTest": null,
   "howTo": null,
   "effects": {
    "sounds": true,
    "caller": true,
    "leds": true,
    "master": 80,
    "muted": false,
    "volume": 80,
    "rev": 0
   },
   "quickGames": {
    "solo": [
     {
      "game": "121",
      "options": {
       "visits": 4,
       "refill": false
      }
     },
     null,
     null
    ],
    "multi": [
     {
      "game": "x01",
      "options": {
       "startScore": 501,
       "checkIn": "straight",
       "checkOut": "double",
       "matchMode": {
        "kind": "off"
       },
       "maxRounds": 0
      }
     },
     null,
     null
    ]
   },
   "lang": "en",
   "tournaments": [],
   "tournamentHistory": [],
   "shownTournament": null,
   "summaryTournament": null,
   "you": {
    "clientId": "kiosk",
    "isPilot": true,
    "isLocal": true
   }
  }
 },
 {
  "id": "atc",
  "label": "Around the Clock",
  "state": {
   "pilot": {
    "clientId": "",
    "deviceName": "Laptop",
    "connected": true
   },
   "board": {
    "address": "192.168.1.50:3180",
    "fake": false,
    "connected": true,
    "version": "0.27.0",
    "detecting": true,
    "lastEvent": null,
    "log": [],
    "frameAt": null,
    "raw": null,
    "takeout": {
     "active": false,
     "since": null
    },
    "busy": null
   },
   "match": {
    "key": "7042ab77-02d3-48b6-8fa8-5ded064f19a1",
    "game": "atc",
    "options": {
     "order": "numeric",
     "target": "any",
     "skips": true,
     "coop": false,
     "bullOff": "off"
    },
    "description": "ATC · Any · 1–20 · Skips",
    "roster": [
     {
      "playerId": 3,
      "name": "Kuba"
     },
     {
      "playerId": 4,
      "name": "Ola"
     }
    ],
    "startedAt": 1797256897780,
    "view": {
     "removed": [
      null,
      null
     ],
     "bullOff": null,
     "order": [
      0,
      1
     ],
     "phase": "throwing",
     "current": 0,
     "visit": {
      "player": 0,
      "darts": [
       {
        "dart": {
         "n": 6,
         "m": 1
        },
        "coords": {
         "x": 0.2255945283199017,
         "y": -0.012680232582024985
        },
        "at": 1797256897804
       }
      ],
      "dartsLeft": 2,
      "good": [
       true
      ],
      "verdict": null,
      "bust": false,
      "checkout": false
     },
     "winners": [],
     "result": "",
     "scores": [
      null,
      null
     ],
     "stats": [
      {
       "darts": 7,
       "hits": 6,
       "bestStreak": 4
      },
      {
       "darts": 6,
       "hits": 3,
       "bestStreak": 1
      }
     ],
     "teamDarts": null,
     "hero": {
      "big": "7",
      "caption": "Target",
      "note": "6 / 21 · 7 darts"
     },
     "rows": [
      {
       "value": "7",
       "meta": "6 / 21 · 7 darts",
       "out": false
      },
      {
       "value": "4",
       "meta": "3 / 21 · 6 darts",
       "out": false
      }
     ],
     "targets": [
      1,
      2,
      3,
      4,
      5,
      6,
      7,
      8,
      9,
      10,
      11,
      12,
      13,
      14,
      15,
      16,
      17,
      18,
      19,
      20,
      25
     ],
     "progress": [
      6,
      3
     ]
    },
    "resumed": false,
    "lastFix": null,
    "record": {
     "label": "ATC · Any · Skips",
     "value": "21 darts",
     "raw": 21,
     "by": "Ania",
     "at": 1797256897292,
     "better": "lower",
     "coop": false,
     "personal": [
      null,
      {
       "raw": 30,
       "value": "30 darts",
       "by": "Ola",
       "at": 1797256897441,
       "place": 5
      }
     ],
     "team": null,
     "top": [
      {
       "raw": 21,
       "value": "21 darts",
       "by": "Ania",
       "at": 1797256897292,
       "place": 1
      },
      {
       "raw": 24,
       "value": "24 darts",
       "by": "Ewa",
       "at": 1794772897168,
       "place": 2
      },
      {
       "raw": 24,
       "value": "24 darts",
       "by": "Bartek",
       "at": 1797256897367,
       "place": 3
      },
      {
       "raw": 27,
       "value": "27 darts",
       "by": "Zosia",
       "at": 1794794497168,
       "place": 4
      },
      {
       "raw": 30,
       "value": "30 darts",
       "by": "Ola",
       "at": 1797256897441,
       "place": 5
      }
     ]
    },
    "intro": false,
    "newRecord": null,
    "bullTakeout": false,
    "turnPass": 4,
    "tournament": null
   },
   "lastMatch": {
    "id": 101,
    "game": "x01",
    "description": "X01 · 501 · Double out · First to 1 leg",
    "endedAt": 1797256897720,
    "status": "finished",
    "tournament": false,
    "players": [
     {
      "playerId": 1,
      "name": "Ania",
      "value": "1",
      "avg": 180,
      "winner": true,
      "left": false
     },
     {
      "playerId": 2,
      "name": "Bartek",
      "value": "0",
      "avg": 60,
      "winner": false,
      "left": false
     },
     {
      "playerId": 3,
      "name": "Kuba",
      "value": "1",
      "avg": 180,
      "winner": true,
      "left": false
     },
     {
      "playerId": 4,
      "name": "Ola",
      "value": "0",
      "avg": 60,
      "winner": false,
      "left": false
     },
     {
      "playerId": 5,
      "name": "Maksymilian Wierzbicki",
      "value": "1",
      "avg": 141,
      "winner": true,
      "left": false
     }
    ],
    "checkout": "D12",
    "teams": [
     [
      0,
      2,
      4
     ],
     [
      1,
      3
     ]
    ]
   },
   "summary": null,
   "players": [
    {
     "id": 1,
     "name": "Ania",
     "archived": false,
     "avatar": {
      "kind": "figure",
      "color": "#E0325F",
      "fig": {
       "skin": "#EBC2A4",
       "hair": "long",
       "hairColor": "#8a4b2a",
       "beard": "none",
       "beardColor": "#3a2a22",
       "glasses": "none",
       "earrings": "none",
       "hat": "none",
       "top": "vneck",
       "topColor": "auto"
      }
     }
    },
    {
     "id": 2,
     "name": "Bartek",
     "archived": false,
     "avatar": {
      "kind": "figure",
      "color": "#16B2C9",
      "fig": {
       "skin": "#EBC2A4",
       "hair": "quiff",
       "hairColor": "#3a2a22",
       "beard": "short",
       "beardColor": "#3a2a22",
       "glasses": "none",
       "earrings": "none",
       "hat": "none",
       "top": "hoodie",
       "topColor": "auto"
      }
     }
    },
    {
     "id": 6,
     "name": "Ewa",
     "archived": false,
     "avatar": {
      "kind": "initials",
      "color": null
     }
    },
    {
     "id": 3,
     "name": "Kuba",
     "archived": false,
     "avatar": {
      "kind": "icon",
      "color": "#F5D63D",
      "icon": "crown"
     }
    },
    {
     "id": 5,
     "name": "Maksymilian Wierzbicki",
     "archived": false,
     "avatar": {
      "kind": "figure",
      "color": "#3CCB7F",
      "fig": {
       "skin": "#7B4D33",
       "hair": "afro",
       "hairColor": "#1b1b1f",
       "beard": "none",
       "beardColor": "#3a2a22",
       "glasses": "none",
       "earrings": "none",
       "hat": "headphones",
       "top": "jersey",
       "topColor": "auto"
      }
     }
    },
    {
     "id": 4,
     "name": "Ola",
     "archived": false,
     "avatar": {
      "kind": "figure",
      "color": "#4F8CFF",
      "fig": {
       "skin": "#F6DCC6",
       "hair": "bun",
       "hairColor": "#e0c27a",
       "beard": "none",
       "beardColor": "#3a2a22",
       "glasses": "round",
       "earrings": "none",
       "hat": "none",
       "top": "collar",
       "topColor": "#2B2B33"
      }
     }
    },
    {
     "id": 7,
     "name": "Tomek",
     "archived": false,
     "avatar": {
      "kind": "icon",
      "color": "#FF7A59",
      "icon": "flame"
     }
    },
    {
     "id": 8,
     "name": "Zosia",
     "archived": false,
     "avatar": {
      "kind": "initials",
      "color": "#F472B6"
     }
    }
   ],
   "recentPlayerIds": [
    1,
    2,
    3,
    4,
    5,
    8,
    6,
    7
   ],
   "urls": [
    "http://192.168.1.115:3000/",
    "http://172.22.16.1:3000/"
   ],
   "showQr": false,
   "rotateBoardDue": false,
   "boardTest": null,
   "howTo": null,
   "effects": {
    "sounds": true,
    "caller": true,
    "leds": true,
    "master": 80,
    "muted": false,
    "volume": 80,
    "rev": 0
   },
   "quickGames": {
    "solo": [
     {
      "game": "121",
      "options": {
       "visits": 4,
       "refill": false
      }
     },
     null,
     null
    ],
    "multi": [
     {
      "game": "x01",
      "options": {
       "startScore": 501,
       "checkIn": "straight",
       "checkOut": "double",
       "matchMode": {
        "kind": "off"
       },
       "maxRounds": 0
      }
     },
     null,
     null
    ]
   },
   "lang": "en",
   "tournaments": [],
   "tournamentHistory": [],
   "shownTournament": null,
   "summaryTournament": null,
   "you": {
    "clientId": "kiosk",
    "isPilot": true,
    "isLocal": true
   }
  }
 },
 {
  "id": "cricket",
  "label": "Cricket",
  "state": {
   "pilot": {
    "clientId": "",
    "deviceName": "Laptop",
    "connected": true
   },
   "board": {
    "address": "192.168.1.50:3180",
    "fake": false,
    "connected": true,
    "version": "0.27.0",
    "detecting": true,
    "lastEvent": null,
    "log": [],
    "frameAt": null,
    "raw": null,
    "takeout": {
     "active": false,
     "since": null
    },
    "busy": null
   },
   "match": {
    "key": "0b772380-2e3a-474d-a6a5-c43d23599462",
    "game": "cricket",
    "options": {
     "mode": "standard",
     "bullOff": "off",
     "sectors": "classic"
    },
    "description": "Cricket · Standard",
    "roster": [
     {
      "playerId": 1,
      "name": "Ania"
     },
     {
      "playerId": 2,
      "name": "Bartek"
     }
    ],
    "startedAt": 1797256897807,
    "view": {
     "removed": [
      null,
      null
     ],
     "bullOff": null,
     "order": [
      0,
      1
     ],
     "phase": "throwing",
     "current": 0,
     "visit": {
      "player": 0,
      "darts": [
       {
        "dart": {
         "n": 16,
         "m": 1
        },
        "coords": {
         "x": -0.17369726782823464,
         "y": -0.15642895693366698
        },
        "at": 1797256897830
       }
      ],
      "dartsLeft": 2,
      "good": [
       true
      ],
      "verdict": null,
      "bust": false,
      "checkout": false
     },
     "winners": [],
     "hero": {
      "big": "20",
      "caption": "Points",
      "note": "MPR 5.57"
     },
     "rows": [
      {
       "value": "20",
       "meta": "MPR 5.57",
       "out": false
      },
      {
       "value": "0",
       "meta": "MPR 2.00",
       "out": false
      }
     ],
     "result": "",
     "scores": [
      null,
      null
     ],
     "stats": [
      {
       "darts": 7,
       "marks": 13,
       "points": 20,
       "closed": 3,
       "bestVisit": 7
      },
      {
       "darts": 6,
       "marks": 4,
       "points": 0,
       "closed": 1,
       "bestVisit": 2
      }
     ],
     "sectors": [
      20,
      19,
      18,
      17,
      16,
      15,
      25
     ],
     "marks": [
      [
       3,
       3,
       3,
       2,
       1,
       0,
       0
      ],
      [
       3,
       1,
       0,
       0,
       0,
       0,
       0
      ]
     ],
     "points": [
      20,
      0
     ],
     "dead": [
      true,
      false,
      false,
      false,
      false,
      false,
      false
     ],
     "solo": false,
     "visitMarks": 1
    },
    "resumed": false,
    "lastFix": null,
    "record": null,
    "intro": false,
    "newRecord": null,
    "bullTakeout": false,
    "turnPass": 4,
    "tournament": null
   },
   "lastMatch": {
    "id": 101,
    "game": "x01",
    "description": "X01 · 501 · Double out · First to 1 leg",
    "endedAt": 1797256897720,
    "status": "finished",
    "tournament": false,
    "players": [
     {
      "playerId": 1,
      "name": "Ania",
      "value": "1",
      "avg": 180,
      "winner": true,
      "left": false
     },
     {
      "playerId": 2,
      "name": "Bartek",
      "value": "0",
      "avg": 60,
      "winner": false,
      "left": false
     },
     {
      "playerId": 3,
      "name": "Kuba",
      "value": "1",
      "avg": 180,
      "winner": true,
      "left": false
     },
     {
      "playerId": 4,
      "name": "Ola",
      "value": "0",
      "avg": 60,
      "winner": false,
      "left": false
     },
     {
      "playerId": 5,
      "name": "Maksymilian Wierzbicki",
      "value": "1",
      "avg": 141,
      "winner": true,
      "left": false
     }
    ],
    "checkout": "D12",
    "teams": [
     [
      0,
      2,
      4
     ],
     [
      1,
      3
     ]
    ]
   },
   "summary": null,
   "players": [
    {
     "id": 1,
     "name": "Ania",
     "archived": false,
     "avatar": {
      "kind": "figure",
      "color": "#E0325F",
      "fig": {
       "skin": "#EBC2A4",
       "hair": "long",
       "hairColor": "#8a4b2a",
       "beard": "none",
       "beardColor": "#3a2a22",
       "glasses": "none",
       "earrings": "none",
       "hat": "none",
       "top": "vneck",
       "topColor": "auto"
      }
     }
    },
    {
     "id": 2,
     "name": "Bartek",
     "archived": false,
     "avatar": {
      "kind": "figure",
      "color": "#16B2C9",
      "fig": {
       "skin": "#EBC2A4",
       "hair": "quiff",
       "hairColor": "#3a2a22",
       "beard": "short",
       "beardColor": "#3a2a22",
       "glasses": "none",
       "earrings": "none",
       "hat": "none",
       "top": "hoodie",
       "topColor": "auto"
      }
     }
    },
    {
     "id": 6,
     "name": "Ewa",
     "archived": false,
     "avatar": {
      "kind": "initials",
      "color": null
     }
    },
    {
     "id": 3,
     "name": "Kuba",
     "archived": false,
     "avatar": {
      "kind": "icon",
      "color": "#F5D63D",
      "icon": "crown"
     }
    },
    {
     "id": 5,
     "name": "Maksymilian Wierzbicki",
     "archived": false,
     "avatar": {
      "kind": "figure",
      "color": "#3CCB7F",
      "fig": {
       "skin": "#7B4D33",
       "hair": "afro",
       "hairColor": "#1b1b1f",
       "beard": "none",
       "beardColor": "#3a2a22",
       "glasses": "none",
       "earrings": "none",
       "hat": "headphones",
       "top": "jersey",
       "topColor": "auto"
      }
     }
    },
    {
     "id": 4,
     "name": "Ola",
     "archived": false,
     "avatar": {
      "kind": "figure",
      "color": "#4F8CFF",
      "fig": {
       "skin": "#F6DCC6",
       "hair": "bun",
       "hairColor": "#e0c27a",
       "beard": "none",
       "beardColor": "#3a2a22",
       "glasses": "round",
       "earrings": "none",
       "hat": "none",
       "top": "collar",
       "topColor": "#2B2B33"
      }
     }
    },
    {
     "id": 7,
     "name": "Tomek",
     "archived": false,
     "avatar": {
      "kind": "icon",
      "color": "#FF7A59",
      "icon": "flame"
     }
    },
    {
     "id": 8,
     "name": "Zosia",
     "archived": false,
     "avatar": {
      "kind": "initials",
      "color": "#F472B6"
     }
    }
   ],
   "recentPlayerIds": [
    1,
    2,
    3,
    4,
    5,
    8,
    6,
    7
   ],
   "urls": [
    "http://192.168.1.115:3000/",
    "http://172.22.16.1:3000/"
   ],
   "showQr": false,
   "rotateBoardDue": false,
   "boardTest": null,
   "howTo": null,
   "effects": {
    "sounds": true,
    "caller": true,
    "leds": true,
    "master": 80,
    "muted": false,
    "volume": 80,
    "rev": 0
   },
   "quickGames": {
    "solo": [
     {
      "game": "121",
      "options": {
       "visits": 4,
       "refill": false
      }
     },
     null,
     null
    ],
    "multi": [
     {
      "game": "x01",
      "options": {
       "startScore": 501,
       "checkIn": "straight",
       "checkOut": "double",
       "matchMode": {
        "kind": "off"
       },
       "maxRounds": 0
      }
     },
     null,
     null
    ]
   },
   "lang": "en",
   "tournaments": [],
   "tournamentHistory": [],
   "shownTournament": null,
   "summaryTournament": null,
   "you": {
    "clientId": "kiosk",
    "isPilot": true,
    "isLocal": true
   }
  }
 },
 {
  "id": "121",
  "label": "121",
  "state": {
   "pilot": {
    "clientId": "",
    "deviceName": "Laptop",
    "connected": true
   },
   "board": {
    "address": "192.168.1.50:3180",
    "fake": false,
    "connected": true,
    "version": "0.27.0",
    "detecting": true,
    "lastEvent": null,
    "log": [],
    "frameAt": null,
    "raw": null,
    "takeout": {
     "active": false,
     "since": null
    },
    "busy": null
   },
   "match": {
    "key": "b9b8a3ab-d0e8-46b9-928b-28861895ee5d",
    "game": "121",
    "options": {
     "visits": 3,
     "refill": true,
     "bullOff": "off"
    },
    "description": "121 · 3 visits · Refill lives",
    "roster": [
     {
      "playerId": 3,
      "name": "Kuba"
     }
    ],
    "startedAt": 1797256897833,
    "view": {
     "removed": [
      null
     ],
     "bullOff": null,
     "order": [
      0
     ],
     "phase": "throwing",
     "current": 0,
     "visit": {
      "player": 0,
      "darts": [
       {
        "dart": {
         "n": 20,
         "m": 1
        },
        "coords": {
         "x": -0.018952650061081273,
         "y": 0.3373021390659567
        },
        "at": 1797256897850
       },
       {
        "dart": {
         "n": 20,
         "m": 1
        },
        "coords": {
         "x": -0.03798030715216106,
         "y": 0.8518533101133842
        },
        "at": 1797256897851
       }
      ],
      "dartsLeft": 1,
      "good": [
       true,
       true
      ],
      "verdict": null,
      "bust": false,
      "checkout": false
     },
     "winners": [],
     "hero": {
      "big": "81",
      "caption": "Target 121",
      "note": ""
     },
     "rows": [
      {
       "value": "0",
       "meta": "0 checkouts · 1 attempt",
       "out": false
      }
     ],
     "result": "No target checked out",
     "scores": [
      null
     ],
     "stats": [
      {
       "darts": 9,
       "checkouts": 0,
       "attempts": 1,
       "checkoutDarts": 0
      }
     ],
     "target": 121,
     "remaining": 81,
     "lives": 2,
     "attemptLeft": 7,
     "attemptDarts": 9,
     "checkout": null,
     "setup": {
      "route": "T19",
      "leaves": 24
     },
     "coop": false
    },
    "resumed": false,
    "lastFix": null,
    "record": {
     "label": "121 · 3 visits · Refill lives",
     "value": "Target 139",
     "raw": 139,
     "by": "Ewa",
     "at": 1795680097179,
     "better": "higher",
     "coop": false,
     "personal": [
      null
     ],
     "team": null,
     "top": [
      {
       "raw": 139,
       "value": "Target 139",
       "by": "Ewa",
       "at": 1795680097179,
       "place": 1
      },
      {
       "raw": 136,
       "value": "Target 136",
       "by": "Zosia",
       "at": 1795701697180,
       "place": 2
      },
      {
       "raw": 132,
       "value": "Target 132",
       "by": "Ola",
       "at": 1795723297180,
       "place": 3
      }
     ]
    },
    "intro": false,
    "newRecord": null,
    "bullTakeout": false,
    "turnPass": 3,
    "tournament": null
   },
   "lastMatch": {
    "id": 101,
    "game": "x01",
    "description": "X01 · 501 · Double out · First to 1 leg",
    "endedAt": 1797256897720,
    "status": "finished",
    "tournament": false,
    "players": [
     {
      "playerId": 1,
      "name": "Ania",
      "value": "1",
      "avg": 180,
      "winner": true,
      "left": false
     },
     {
      "playerId": 2,
      "name": "Bartek",
      "value": "0",
      "avg": 60,
      "winner": false,
      "left": false
     },
     {
      "playerId": 3,
      "name": "Kuba",
      "value": "1",
      "avg": 180,
      "winner": true,
      "left": false
     },
     {
      "playerId": 4,
      "name": "Ola",
      "value": "0",
      "avg": 60,
      "winner": false,
      "left": false
     },
     {
      "playerId": 5,
      "name": "Maksymilian Wierzbicki",
      "value": "1",
      "avg": 141,
      "winner": true,
      "left": false
     }
    ],
    "checkout": "D12",
    "teams": [
     [
      0,
      2,
      4
     ],
     [
      1,
      3
     ]
    ]
   },
   "summary": null,
   "players": [
    {
     "id": 1,
     "name": "Ania",
     "archived": false,
     "avatar": {
      "kind": "figure",
      "color": "#E0325F",
      "fig": {
       "skin": "#EBC2A4",
       "hair": "long",
       "hairColor": "#8a4b2a",
       "beard": "none",
       "beardColor": "#3a2a22",
       "glasses": "none",
       "earrings": "none",
       "hat": "none",
       "top": "vneck",
       "topColor": "auto"
      }
     }
    },
    {
     "id": 2,
     "name": "Bartek",
     "archived": false,
     "avatar": {
      "kind": "figure",
      "color": "#16B2C9",
      "fig": {
       "skin": "#EBC2A4",
       "hair": "quiff",
       "hairColor": "#3a2a22",
       "beard": "short",
       "beardColor": "#3a2a22",
       "glasses": "none",
       "earrings": "none",
       "hat": "none",
       "top": "hoodie",
       "topColor": "auto"
      }
     }
    },
    {
     "id": 6,
     "name": "Ewa",
     "archived": false,
     "avatar": {
      "kind": "initials",
      "color": null
     }
    },
    {
     "id": 3,
     "name": "Kuba",
     "archived": false,
     "avatar": {
      "kind": "icon",
      "color": "#F5D63D",
      "icon": "crown"
     }
    },
    {
     "id": 5,
     "name": "Maksymilian Wierzbicki",
     "archived": false,
     "avatar": {
      "kind": "figure",
      "color": "#3CCB7F",
      "fig": {
       "skin": "#7B4D33",
       "hair": "afro",
       "hairColor": "#1b1b1f",
       "beard": "none",
       "beardColor": "#3a2a22",
       "glasses": "none",
       "earrings": "none",
       "hat": "headphones",
       "top": "jersey",
       "topColor": "auto"
      }
     }
    },
    {
     "id": 4,
     "name": "Ola",
     "archived": false,
     "avatar": {
      "kind": "figure",
      "color": "#4F8CFF",
      "fig": {
       "skin": "#F6DCC6",
       "hair": "bun",
       "hairColor": "#e0c27a",
       "beard": "none",
       "beardColor": "#3a2a22",
       "glasses": "round",
       "earrings": "none",
       "hat": "none",
       "top": "collar",
       "topColor": "#2B2B33"
      }
     }
    },
    {
     "id": 7,
     "name": "Tomek",
     "archived": false,
     "avatar": {
      "kind": "icon",
      "color": "#FF7A59",
      "icon": "flame"
     }
    },
    {
     "id": 8,
     "name": "Zosia",
     "archived": false,
     "avatar": {
      "kind": "initials",
      "color": "#F472B6"
     }
    }
   ],
   "recentPlayerIds": [
    1,
    2,
    3,
    4,
    5,
    8,
    6,
    7
   ],
   "urls": [
    "http://192.168.1.115:3000/",
    "http://172.22.16.1:3000/"
   ],
   "showQr": false,
   "rotateBoardDue": false,
   "boardTest": null,
   "howTo": null,
   "effects": {
    "sounds": true,
    "caller": true,
    "leds": true,
    "master": 80,
    "muted": false,
    "volume": 80,
    "rev": 0
   },
   "quickGames": {
    "solo": [
     {
      "game": "121",
      "options": {
       "visits": 4,
       "refill": false
      }
     },
     null,
     null
    ],
    "multi": [
     {
      "game": "x01",
      "options": {
       "startScore": 501,
       "checkIn": "straight",
       "checkOut": "double",
       "matchMode": {
        "kind": "off"
       },
       "maxRounds": 0
      }
     },
     null,
     null
    ]
   },
   "lang": "en",
   "tournaments": [],
   "tournamentHistory": [],
   "shownTournament": null,
   "summaryTournament": null,
   "you": {
    "clientId": "kiosk",
    "isPilot": true,
    "isLocal": true
   }
  }
 },
 {
  "id": "catch40",
  "label": "Catch 40",
  "state": {
   "pilot": {
    "clientId": "",
    "deviceName": "Laptop",
    "connected": true
   },
   "board": {
    "address": "192.168.1.50:3180",
    "fake": false,
    "connected": true,
    "version": "0.27.0",
    "detecting": true,
    "lastEvent": null,
    "log": [],
    "frameAt": null,
    "raw": null,
    "takeout": {
     "active": false,
     "since": null
    },
    "busy": null
   },
   "match": {
    "key": "bfcb3fb1-e3da-4252-b316-316a7d306a05",
    "game": "catch40",
    "options": {
     "bullOff": "off",
     "targets": 40
    },
    "description": "Catch 40 · 40 targets",
    "roster": [
     {
      "playerId": 4,
      "name": "Ola"
     },
     {
      "playerId": 2,
      "name": "Bartek"
     }
    ],
    "startedAt": 1797256897853,
    "view": {
     "removed": [
      null,
      null
     ],
     "bullOff": null,
     "order": [
      0,
      1
     ],
     "phase": "throwing",
     "current": 0,
     "visit": {
      "player": 0,
      "darts": [
       {
        "dart": {
         "n": 20,
         "m": 1
        },
        "coords": {
         "x": -0.02156957809051994,
         "y": 0.21876780429932055
        },
        "at": 1797256897869
       }
      ],
      "dartsLeft": 2,
      "good": [
       true
      ],
      "verdict": null,
      "bust": false,
      "checkout": false
     },
     "winners": [],
     "hero": {
      "big": "42",
      "caption": "Target 62",
      "note": "Visit 1 of 2"
     },
     "rows": [
      {
       "value": "0",
       "meta": "Target 62",
       "out": false
      },
      {
       "value": "0",
       "meta": "Target 62",
       "out": false
      }
     ],
     "result": "",
     "scores": [
      null,
      null
     ],
     "stats": [
      {
       "points": 0,
       "attempts": 1,
       "checkouts": 0,
       "checkoutDarts": 0,
       "threes": 0,
       "darts": 6
      },
      {
       "points": 0,
       "attempts": 1,
       "checkouts": 0,
       "checkoutDarts": 0,
       "threes": 0,
       "darts": 5
      }
     ],
     "target": 62,
     "targets": 40,
     "remaining": 42,
     "attemptLeft": 5,
     "attemptDarts": 6,
     "points": [
      0,
      0
     ],
     "progress": [
      1,
      1
     ],
     "history": [
      0
     ],
     "checkout": "S2 · D20",
     "setup": null
    },
    "resumed": false,
    "lastFix": null,
    "record": {
     "label": "Catch 40 · 40 targets",
     "value": "88 points",
     "raw": 88,
     "by": "Ewa",
     "at": 1796392897186,
     "better": "higher",
     "coop": false,
     "personal": [
      {
       "raw": 81,
       "value": "81 points",
       "by": "Ola",
       "at": 1796436097186,
       "place": 3
      },
      null
     ],
     "team": null,
     "top": [
      {
       "raw": 88,
       "value": "88 points",
       "by": "Ewa",
       "at": 1796392897186,
       "place": 1
      },
      {
       "raw": 85,
       "value": "85 points",
       "by": "Zosia",
       "at": 1796414497186,
       "place": 2
      },
      {
       "raw": 81,
       "value": "81 points",
       "by": "Ola",
       "at": 1796436097186,
       "place": 3
      }
     ]
    },
    "intro": false,
    "newRecord": null,
    "bullTakeout": false,
    "turnPass": 4,
    "tournament": null
   },
   "lastMatch": {
    "id": 101,
    "game": "x01",
    "description": "X01 · 501 · Double out · First to 1 leg",
    "endedAt": 1797256897720,
    "status": "finished",
    "tournament": false,
    "players": [
     {
      "playerId": 1,
      "name": "Ania",
      "value": "1",
      "avg": 180,
      "winner": true,
      "left": false
     },
     {
      "playerId": 2,
      "name": "Bartek",
      "value": "0",
      "avg": 60,
      "winner": false,
      "left": false
     },
     {
      "playerId": 3,
      "name": "Kuba",
      "value": "1",
      "avg": 180,
      "winner": true,
      "left": false
     },
     {
      "playerId": 4,
      "name": "Ola",
      "value": "0",
      "avg": 60,
      "winner": false,
      "left": false
     },
     {
      "playerId": 5,
      "name": "Maksymilian Wierzbicki",
      "value": "1",
      "avg": 141,
      "winner": true,
      "left": false
     }
    ],
    "checkout": "D12",
    "teams": [
     [
      0,
      2,
      4
     ],
     [
      1,
      3
     ]
    ]
   },
   "summary": null,
   "players": [
    {
     "id": 1,
     "name": "Ania",
     "archived": false,
     "avatar": {
      "kind": "figure",
      "color": "#E0325F",
      "fig": {
       "skin": "#EBC2A4",
       "hair": "long",
       "hairColor": "#8a4b2a",
       "beard": "none",
       "beardColor": "#3a2a22",
       "glasses": "none",
       "earrings": "none",
       "hat": "none",
       "top": "vneck",
       "topColor": "auto"
      }
     }
    },
    {
     "id": 2,
     "name": "Bartek",
     "archived": false,
     "avatar": {
      "kind": "figure",
      "color": "#16B2C9",
      "fig": {
       "skin": "#EBC2A4",
       "hair": "quiff",
       "hairColor": "#3a2a22",
       "beard": "short",
       "beardColor": "#3a2a22",
       "glasses": "none",
       "earrings": "none",
       "hat": "none",
       "top": "hoodie",
       "topColor": "auto"
      }
     }
    },
    {
     "id": 6,
     "name": "Ewa",
     "archived": false,
     "avatar": {
      "kind": "initials",
      "color": null
     }
    },
    {
     "id": 3,
     "name": "Kuba",
     "archived": false,
     "avatar": {
      "kind": "icon",
      "color": "#F5D63D",
      "icon": "crown"
     }
    },
    {
     "id": 5,
     "name": "Maksymilian Wierzbicki",
     "archived": false,
     "avatar": {
      "kind": "figure",
      "color": "#3CCB7F",
      "fig": {
       "skin": "#7B4D33",
       "hair": "afro",
       "hairColor": "#1b1b1f",
       "beard": "none",
       "beardColor": "#3a2a22",
       "glasses": "none",
       "earrings": "none",
       "hat": "headphones",
       "top": "jersey",
       "topColor": "auto"
      }
     }
    },
    {
     "id": 4,
     "name": "Ola",
     "archived": false,
     "avatar": {
      "kind": "figure",
      "color": "#4F8CFF",
      "fig": {
       "skin": "#F6DCC6",
       "hair": "bun",
       "hairColor": "#e0c27a",
       "beard": "none",
       "beardColor": "#3a2a22",
       "glasses": "round",
       "earrings": "none",
       "hat": "none",
       "top": "collar",
       "topColor": "#2B2B33"
      }
     }
    },
    {
     "id": 7,
     "name": "Tomek",
     "archived": false,
     "avatar": {
      "kind": "icon",
      "color": "#FF7A59",
      "icon": "flame"
     }
    },
    {
     "id": 8,
     "name": "Zosia",
     "archived": false,
     "avatar": {
      "kind": "initials",
      "color": "#F472B6"
     }
    }
   ],
   "recentPlayerIds": [
    1,
    2,
    3,
    4,
    5,
    8,
    6,
    7
   ],
   "urls": [
    "http://192.168.1.115:3000/",
    "http://172.22.16.1:3000/"
   ],
   "showQr": false,
   "rotateBoardDue": false,
   "boardTest": null,
   "howTo": null,
   "effects": {
    "sounds": true,
    "caller": true,
    "leds": true,
    "master": 80,
    "muted": false,
    "volume": 80,
    "rev": 0
   },
   "quickGames": {
    "solo": [
     {
      "game": "121",
      "options": {
       "visits": 4,
       "refill": false
      }
     },
     null,
     null
    ],
    "multi": [
     {
      "game": "x01",
      "options": {
       "startScore": 501,
       "checkIn": "straight",
       "checkOut": "double",
       "matchMode": {
        "kind": "off"
       },
       "maxRounds": 0
      }
     },
     null,
     null
    ]
   },
   "lang": "en",
   "tournaments": [],
   "tournamentHistory": [],
   "shownTournament": null,
   "summaryTournament": null,
   "you": {
    "clientId": "kiosk",
    "isPilot": true,
    "isLocal": true
   }
  }
 },
 {
  "id": "shanghai",
  "label": "Shanghai",
  "state": {
   "pilot": {
    "clientId": "",
    "deviceName": "Laptop",
    "connected": true
   },
   "board": {
    "address": "192.168.1.50:3180",
    "fake": false,
    "connected": true,
    "version": "0.27.0",
    "detecting": true,
    "lastEvent": null,
    "log": [],
    "frameAt": null,
    "raw": null,
    "takeout": {
     "active": false,
     "since": null
    },
    "busy": null
   },
   "match": {
    "key": "fc80cf67-1564-479e-b6f2-82c3f99ad687",
    "game": "shanghai",
    "options": {
     "rounds": 7,
     "bullOff": "off"
    },
    "description": "Shanghai · 7 rounds",
    "roster": [
     {
      "playerId": 1,
      "name": "Ania"
     },
     {
      "playerId": 3,
      "name": "Kuba"
     },
     {
      "playerId": 4,
      "name": "Ola"
     }
    ],
    "startedAt": 1797256897871,
    "view": {
     "removed": [
      null,
      null,
      null
     ],
     "bullOff": null,
     "order": [
      0,
      1,
      2
     ],
     "phase": "throwing",
     "current": 0,
     "visit": {
      "player": 0,
      "darts": [
       {
        "dart": {
         "n": 2,
         "m": 1
        },
        "coords": {
         "x": 0.3988308067306383,
         "y": -0.5816449274371764
        },
        "at": 1797256897888
       },
       {
        "dart": {
         "n": 2,
         "m": 2
        },
        "coords": {
         "x": 0.5080028817792006,
         "y": -0.8430241804960713
        },
        "at": 1797256897889
       }
      ],
      "dartsLeft": 1,
      "good": [
       true,
       true
      ],
      "verdict": null,
      "bust": false,
      "checkout": false
     },
     "winners": [],
     "hero": {
      "big": "2",
      "caption": "Round 2 / 7",
      "note": "10 points · 6 this visit"
     },
     "rows": [
      {
       "value": "10",
       "meta": "5 hits",
       "out": false
      },
      {
       "value": "3",
       "meta": "1 hit",
       "out": false
      },
      {
       "value": "0",
       "meta": "0 hits",
       "out": false
      }
     ],
     "result": "",
     "scores": [
      null,
      null,
      null
     ],
     "stats": [
      {
       "darts": 5,
       "hits": 5,
       "shanghais": 0,
       "points": 10,
       "bestRound": 6
      },
      {
       "darts": 3,
       "hits": 1,
       "shanghais": 0,
       "points": 3,
       "bestRound": 3
      },
      {
       "darts": 3,
       "hits": 0,
       "shanghais": 0,
       "points": 0,
       "bestRound": 0
      }
     ],
     "round": 2,
     "rounds": 7,
     "sector": 2,
     "tiebreak": false,
     "points": [
      10,
      3,
      0
     ],
     "visitPoints": 6
    },
    "resumed": false,
    "lastFix": null,
    "record": null,
    "intro": false,
    "newRecord": null,
    "bullTakeout": false,
    "turnPass": 3,
    "tournament": null
   },
   "lastMatch": {
    "id": 101,
    "game": "x01",
    "description": "X01 · 501 · Double out · First to 1 leg",
    "endedAt": 1797256897720,
    "status": "finished",
    "tournament": false,
    "players": [
     {
      "playerId": 1,
      "name": "Ania",
      "value": "1",
      "avg": 180,
      "winner": true,
      "left": false
     },
     {
      "playerId": 2,
      "name": "Bartek",
      "value": "0",
      "avg": 60,
      "winner": false,
      "left": false
     },
     {
      "playerId": 3,
      "name": "Kuba",
      "value": "1",
      "avg": 180,
      "winner": true,
      "left": false
     },
     {
      "playerId": 4,
      "name": "Ola",
      "value": "0",
      "avg": 60,
      "winner": false,
      "left": false
     },
     {
      "playerId": 5,
      "name": "Maksymilian Wierzbicki",
      "value": "1",
      "avg": 141,
      "winner": true,
      "left": false
     }
    ],
    "checkout": "D12",
    "teams": [
     [
      0,
      2,
      4
     ],
     [
      1,
      3
     ]
    ]
   },
   "summary": null,
   "players": [
    {
     "id": 1,
     "name": "Ania",
     "archived": false,
     "avatar": {
      "kind": "figure",
      "color": "#E0325F",
      "fig": {
       "skin": "#EBC2A4",
       "hair": "long",
       "hairColor": "#8a4b2a",
       "beard": "none",
       "beardColor": "#3a2a22",
       "glasses": "none",
       "earrings": "none",
       "hat": "none",
       "top": "vneck",
       "topColor": "auto"
      }
     }
    },
    {
     "id": 2,
     "name": "Bartek",
     "archived": false,
     "avatar": {
      "kind": "figure",
      "color": "#16B2C9",
      "fig": {
       "skin": "#EBC2A4",
       "hair": "quiff",
       "hairColor": "#3a2a22",
       "beard": "short",
       "beardColor": "#3a2a22",
       "glasses": "none",
       "earrings": "none",
       "hat": "none",
       "top": "hoodie",
       "topColor": "auto"
      }
     }
    },
    {
     "id": 6,
     "name": "Ewa",
     "archived": false,
     "avatar": {
      "kind": "initials",
      "color": null
     }
    },
    {
     "id": 3,
     "name": "Kuba",
     "archived": false,
     "avatar": {
      "kind": "icon",
      "color": "#F5D63D",
      "icon": "crown"
     }
    },
    {
     "id": 5,
     "name": "Maksymilian Wierzbicki",
     "archived": false,
     "avatar": {
      "kind": "figure",
      "color": "#3CCB7F",
      "fig": {
       "skin": "#7B4D33",
       "hair": "afro",
       "hairColor": "#1b1b1f",
       "beard": "none",
       "beardColor": "#3a2a22",
       "glasses": "none",
       "earrings": "none",
       "hat": "headphones",
       "top": "jersey",
       "topColor": "auto"
      }
     }
    },
    {
     "id": 4,
     "name": "Ola",
     "archived": false,
     "avatar": {
      "kind": "figure",
      "color": "#4F8CFF",
      "fig": {
       "skin": "#F6DCC6",
       "hair": "bun",
       "hairColor": "#e0c27a",
       "beard": "none",
       "beardColor": "#3a2a22",
       "glasses": "round",
       "earrings": "none",
       "hat": "none",
       "top": "collar",
       "topColor": "#2B2B33"
      }
     }
    },
    {
     "id": 7,
     "name": "Tomek",
     "archived": false,
     "avatar": {
      "kind": "icon",
      "color": "#FF7A59",
      "icon": "flame"
     }
    },
    {
     "id": 8,
     "name": "Zosia",
     "archived": false,
     "avatar": {
      "kind": "initials",
      "color": "#F472B6"
     }
    }
   ],
   "recentPlayerIds": [
    1,
    2,
    3,
    4,
    5,
    8,
    6,
    7
   ],
   "urls": [
    "http://192.168.1.115:3000/",
    "http://172.22.16.1:3000/"
   ],
   "showQr": false,
   "rotateBoardDue": false,
   "boardTest": null,
   "howTo": null,
   "effects": {
    "sounds": true,
    "caller": true,
    "leds": true,
    "master": 80,
    "muted": false,
    "volume": 80,
    "rev": 0
   },
   "quickGames": {
    "solo": [
     {
      "game": "121",
      "options": {
       "visits": 4,
       "refill": false
      }
     },
     null,
     null
    ],
    "multi": [
     {
      "game": "x01",
      "options": {
       "startScore": 501,
       "checkIn": "straight",
       "checkOut": "double",
       "matchMode": {
        "kind": "off"
       },
       "maxRounds": 0
      }
     },
     null,
     null
    ]
   },
   "lang": "en",
   "tournaments": [],
   "tournamentHistory": [],
   "shownTournament": null,
   "summaryTournament": null,
   "you": {
    "clientId": "kiosk",
    "isPilot": true,
    "isLocal": true
   }
  }
 }
];

/** What the lobby fetches from the server, by address. */
export const API: Record<string, unknown> = {
 "/api/lobby/records": [
  {
   "game": "atc",
   "key": "atc:any:noskips",
   "label": "ATC · Any · No skips · 1–20",
   "title": "ATC",
   "sub": "Any · No skips · 1–20",
   "value": "34 darts",
   "who": "Ewa",
   "at": 1794902497169,
   "options": {
    "order": "numeric",
    "target": "any",
    "skips": false,
    "coop": false,
    "bullOff": "off"
   },
   "chase": [
    {
     "who": "Zosia",
     "value": "37 darts"
    },
    {
     "who": "Ola",
     "value": "41 darts"
    }
   ],
   "coop": false,
   "minPlayers": 1,
   "maxPlayers": 1
  },
  {
   "game": "atc",
   "key": "atc:any:noskips:coop",
   "label": "ATC · Any · No skips · Co-op · 1–20",
   "title": "ATC",
   "sub": "Any · No skips · Co-op · 1–20",
   "value": "30 darts",
   "who": "Ewa & Tomek",
   "at": 1794967297170,
   "options": {
    "order": "numeric",
    "target": "any",
    "skips": false,
    "coop": true,
    "bullOff": "off"
   },
   "chase": [
    {
     "who": "Zosia & Kuba",
     "value": "33 darts"
    },
    {
     "who": "Ola & Bartek",
     "value": "37 darts"
    }
   ],
   "coop": true,
   "minPlayers": 2,
   "maxPlayers": 8
  },
  {
   "game": "atc",
   "key": "atc:any:skips",
   "label": "ATC · Any · Skips · 1–20",
   "title": "ATC",
   "sub": "Any · Skips · 1–20",
   "value": "21 darts",
   "who": "Ania",
   "at": 1797256897292,
   "options": {
    "order": "numeric",
    "target": "any",
    "skips": true,
    "coop": false,
    "bullOff": "off"
   },
   "chase": [
    {
     "who": "Ewa",
     "value": "24 darts"
    },
    {
     "who": "Bartek",
     "value": "24 darts"
    }
   ],
   "coop": false,
   "minPlayers": 1,
   "maxPlayers": 1
  },
  {
   "game": "atc",
   "key": "atc:any:skips:coop",
   "label": "ATC · Any · Skips · Co-op · 1–20",
   "title": "ATC",
   "sub": "Any · Skips · Co-op · 1–20",
   "value": "20 darts",
   "who": "Ewa & Tomek",
   "at": 1794837697169,
   "options": {
    "order": "numeric",
    "target": "any",
    "skips": true,
    "coop": true,
    "bullOff": "off"
   },
   "chase": [
    {
     "who": "Zosia & Kuba",
     "value": "23 darts"
    },
    {
     "who": "Ola & Bartek",
     "value": "27 darts"
    }
   ],
   "coop": true,
   "minPlayers": 2,
   "maxPlayers": 8
  },
  {
   "game": "atc",
   "key": "atc:doubles",
   "label": "ATC · Doubles · 1–20",
   "title": "ATC",
   "sub": "Doubles · 1–20",
   "value": "58 darts",
   "who": "Ewa",
   "at": 1795032097170,
   "options": {
    "order": "numeric",
    "target": "doubles",
    "skips": true,
    "coop": false,
    "bullOff": "off"
   },
   "chase": [
    {
     "who": "Zosia",
     "value": "61 darts"
    },
    {
     "who": "Ola",
     "value": "65 darts"
    }
   ],
   "coop": false,
   "minPlayers": 1,
   "maxPlayers": 1
  },
  {
   "game": "atc",
   "key": "atc:doubles:coop",
   "label": "ATC · Doubles · Co-op · 1–20",
   "title": "ATC",
   "sub": "Doubles · Co-op · 1–20",
   "value": "54 darts",
   "who": "Ewa & Tomek",
   "at": 1795096897171,
   "options": {
    "order": "numeric",
    "target": "doubles",
    "skips": true,
    "coop": true,
    "bullOff": "off"
   },
   "chase": [
    {
     "who": "Zosia & Kuba",
     "value": "57 darts"
    },
    {
     "who": "Ola & Bartek",
     "value": "61 darts"
    }
   ],
   "coop": true,
   "minPlayers": 2,
   "maxPlayers": 8
  },
  {
   "game": "atc",
   "key": "atc:trebles",
   "label": "ATC · Trebles · 1–20",
   "title": "ATC",
   "sub": "Trebles · 1–20",
   "value": "66 darts",
   "who": "Ewa",
   "at": 1795161697172,
   "options": {
    "order": "numeric",
    "target": "trebles",
    "skips": true,
    "coop": false,
    "bullOff": "off"
   },
   "chase": [
    {
     "who": "Zosia",
     "value": "69 darts"
    },
    {
     "who": "Ola",
     "value": "73 darts"
    }
   ],
   "coop": false,
   "minPlayers": 1,
   "maxPlayers": 1
  },
  {
   "game": "atc",
   "key": "atc:trebles:coop",
   "label": "ATC · Trebles · Co-op · 1–20",
   "title": "ATC",
   "sub": "Trebles · Co-op · 1–20",
   "value": "62 darts",
   "who": "Ewa & Tomek",
   "at": 1795226497173,
   "options": {
    "order": "numeric",
    "target": "trebles",
    "skips": true,
    "coop": true,
    "bullOff": "off"
   },
   "chase": [
    {
     "who": "Zosia & Kuba",
     "value": "65 darts"
    },
    {
     "who": "Ola & Bartek",
     "value": "69 darts"
    }
   ],
   "coop": true,
   "minPlayers": 2,
   "maxPlayers": 8
  },
  {
   "game": "fullboard",
   "key": "fullboard:any",
   "label": "Full Board · Any",
   "title": "Full Board",
   "sub": "Any",
   "value": "48 darts",
   "who": "Ewa",
   "at": 1795291297174,
   "options": {
    "target": "any",
    "coop": false,
    "bullOff": "off"
   },
   "chase": [
    {
     "who": "Zosia",
     "value": "51 darts"
    },
    {
     "who": "Ola",
     "value": "55 darts"
    }
   ],
   "coop": false,
   "minPlayers": 1,
   "maxPlayers": 1
  },
  {
   "game": "fullboard",
   "key": "fullboard:any:coop",
   "label": "Full Board · Any · Co-op",
   "title": "Full Board",
   "sub": "Any · Co-op",
   "value": "42 darts",
   "who": "Ewa & Tomek",
   "at": 1795356097175,
   "options": {
    "target": "any",
    "coop": true,
    "bullOff": "off"
   },
   "chase": [
    {
     "who": "Zosia & Kuba",
     "value": "45 darts"
    },
    {
     "who": "Ola & Bartek",
     "value": "49 darts"
    }
   ],
   "coop": true,
   "minPlayers": 2,
   "maxPlayers": 8
  },
  {
   "game": "fullboard",
   "key": "fullboard:doubles",
   "label": "Full Board · Doubles",
   "title": "Full Board",
   "sub": "Doubles",
   "value": "92 darts",
   "who": "Ewa",
   "at": 1795420897176,
   "options": {
    "target": "doubles",
    "coop": false,
    "bullOff": "off"
   },
   "chase": [
    {
     "who": "Zosia",
     "value": "95 darts"
    },
    {
     "who": "Ola",
     "value": "99 darts"
    }
   ],
   "coop": false,
   "minPlayers": 1,
   "maxPlayers": 1
  },
  {
   "game": "fullboard",
   "key": "fullboard:doubles:coop",
   "label": "Full Board · Doubles · Co-op",
   "title": "Full Board",
   "sub": "Doubles · Co-op",
   "value": "86 darts",
   "who": "Ewa & Tomek",
   "at": 1795485697177,
   "options": {
    "target": "doubles",
    "coop": true,
    "bullOff": "off"
   },
   "chase": [
    {
     "who": "Zosia & Kuba",
     "value": "89 darts"
    },
    {
     "who": "Ola & Bartek",
     "value": "93 darts"
    }
   ],
   "coop": true,
   "minPlayers": 2,
   "maxPlayers": 8
  },
  {
   "game": "fullboard",
   "key": "fullboard:trebles",
   "label": "Full Board · Trebles",
   "title": "Full Board",
   "sub": "Trebles",
   "value": "104 darts",
   "who": "Ewa",
   "at": 1795550497178,
   "options": {
    "target": "trebles",
    "coop": false,
    "bullOff": "off"
   },
   "chase": [
    {
     "who": "Zosia",
     "value": "107 darts"
    },
    {
     "who": "Ola",
     "value": "111 darts"
    }
   ],
   "coop": false,
   "minPlayers": 1,
   "maxPlayers": 1
  },
  {
   "game": "fullboard",
   "key": "fullboard:trebles:coop",
   "label": "Full Board · Trebles · Co-op",
   "title": "Full Board",
   "sub": "Trebles · Co-op",
   "value": "98 darts",
   "who": "Ewa & Tomek",
   "at": 1795615297179,
   "options": {
    "target": "trebles",
    "coop": true,
    "bullOff": "off"
   },
   "chase": [
    {
     "who": "Zosia & Kuba",
     "value": "101 darts"
    },
    {
     "who": "Ola & Bartek",
     "value": "105 darts"
    }
   ],
   "coop": true,
   "minPlayers": 2,
   "maxPlayers": 8
  },
  {
   "game": "121",
   "key": "121:v3:norefill:solo",
   "label": "121 · 3 visits · No refill",
   "title": "121",
   "sub": "3 visits · No refill",
   "value": "Target 132",
   "who": "Ewa",
   "at": 1795809697180,
   "options": {
    "visits": 3,
    "refill": false,
    "bullOff": "off"
   },
   "chase": [
    {
     "who": "Zosia",
     "value": "Target 129"
    },
    {
     "who": "Ola",
     "value": "Target 125"
    }
   ],
   "coop": false,
   "minPlayers": 1,
   "maxPlayers": 1
  },
  {
   "game": "121",
   "key": "121:v3:norefill:coop",
   "label": "121 · 3 visits · No refill · Co-op",
   "title": "121",
   "sub": "3 visits · No refill · Co-op",
   "value": "Target 137",
   "who": "Ewa & Tomek",
   "at": 1795874497181,
   "options": {
    "visits": 3,
    "refill": false,
    "bullOff": "off"
   },
   "chase": [
    {
     "who": "Zosia & Kuba",
     "value": "Target 134"
    },
    {
     "who": "Ola & Bartek",
     "value": "Target 130"
    }
   ],
   "coop": true,
   "minPlayers": 2,
   "maxPlayers": 8
  },
  {
   "game": "121",
   "key": "121:v3:refill:solo",
   "label": "121 · 3 visits · Refill lives",
   "title": "121",
   "sub": "3 visits · Refill lives",
   "value": "Target 139",
   "who": "Ewa",
   "at": 1795680097179,
   "options": {
    "visits": 3,
    "refill": true,
    "bullOff": "off"
   },
   "chase": [
    {
     "who": "Zosia",
     "value": "Target 136"
    },
    {
     "who": "Ola",
     "value": "Target 132"
    }
   ],
   "coop": false,
   "minPlayers": 1,
   "maxPlayers": 1
  },
  {
   "game": "121",
   "key": "121:v3:refill:coop",
   "label": "121 · 3 visits · Refill lives · Co-op",
   "title": "121",
   "sub": "3 visits · Refill lives · Co-op",
   "value": "Target 144",
   "who": "Ewa & Tomek",
   "at": 1795744897180,
   "options": {
    "visits": 3,
    "refill": true,
    "bullOff": "off"
   },
   "chase": [
    {
     "who": "Zosia & Kuba",
     "value": "Target 141"
    },
    {
     "who": "Ola & Bartek",
     "value": "Target 137"
    }
   ],
   "coop": true,
   "minPlayers": 2,
   "maxPlayers": 8
  },
  {
   "game": "121",
   "key": "121:v4:norefill:solo",
   "label": "121 · 4 visits · No refill",
   "title": "121",
   "sub": "4 visits · No refill",
   "value": "Target 139",
   "who": "Ewa",
   "at": 1796068897183,
   "options": {
    "visits": 4,
    "refill": false,
    "bullOff": "off"
   },
   "chase": [
    {
     "who": "Zosia",
     "value": "Target 136"
    },
    {
     "who": "Ola",
     "value": "Target 132"
    }
   ],
   "coop": false,
   "minPlayers": 1,
   "maxPlayers": 1
  },
  {
   "game": "121",
   "key": "121:v4:norefill:coop",
   "label": "121 · 4 visits · No refill · Co-op",
   "title": "121",
   "sub": "4 visits · No refill · Co-op",
   "value": "Target 144",
   "who": "Ewa & Tomek",
   "at": 1796133697184,
   "options": {
    "visits": 4,
    "refill": false,
    "bullOff": "off"
   },
   "chase": [
    {
     "who": "Zosia & Kuba",
     "value": "Target 141"
    },
    {
     "who": "Ola & Bartek",
     "value": "Target 137"
    }
   ],
   "coop": true,
   "minPlayers": 2,
   "maxPlayers": 8
  },
  {
   "game": "121",
   "key": "121:v4:refill:solo",
   "label": "121 · 4 visits · Refill lives",
   "title": "121",
   "sub": "4 visits · Refill lives",
   "value": "Target 146",
   "who": "Ewa",
   "at": 1795939297182,
   "options": {
    "visits": 4,
    "refill": true,
    "bullOff": "off"
   },
   "chase": [
    {
     "who": "Zosia",
     "value": "Target 143"
    },
    {
     "who": "Ola",
     "value": "Target 139"
    }
   ],
   "coop": false,
   "minPlayers": 1,
   "maxPlayers": 1
  },
  {
   "game": "121",
   "key": "121:v4:refill:coop",
   "label": "121 · 4 visits · Refill lives · Co-op",
   "title": "121",
   "sub": "4 visits · Refill lives · Co-op",
   "value": "Target 151",
   "who": "Ewa & Tomek",
   "at": 1796004097182,
   "options": {
    "visits": 4,
    "refill": true,
    "bullOff": "off"
   },
   "chase": [
    {
     "who": "Zosia & Kuba",
     "value": "Target 148"
    },
    {
     "who": "Ola & Bartek",
     "value": "Target 144"
    }
   ],
   "coop": true,
   "minPlayers": 2,
   "maxPlayers": 8
  },
  {
   "game": "catch40",
   "key": "catch40:5",
   "label": "Catch 40 · 5 targets",
   "title": "Catch 40",
   "sub": "5 targets",
   "value": "11 points",
   "who": "Ewa",
   "at": 1796198497184,
   "options": {
    "bullOff": "off",
    "targets": 5
   },
   "chase": [
    {
     "who": "Zosia",
     "value": "8 points"
    },
    {
     "who": "Ola",
     "value": "4 points"
    }
   ],
   "coop": false,
   "minPlayers": 1,
   "maxPlayers": 1
  },
  {
   "game": "catch40",
   "key": "catch40:10",
   "label": "Catch 40 · 10 targets",
   "title": "Catch 40",
   "sub": "10 targets",
   "value": "22 points",
   "who": "Ewa",
   "at": 1796263297185,
   "options": {
    "bullOff": "off",
    "targets": 10
   },
   "chase": [
    {
     "who": "Zosia",
     "value": "19 points"
    },
    {
     "who": "Ola",
     "value": "15 points"
    }
   ],
   "coop": false,
   "minPlayers": 1,
   "maxPlayers": 1
  },
  {
   "game": "catch40",
   "key": "catch40:20",
   "label": "Catch 40 · 20 targets",
   "title": "Catch 40",
   "sub": "20 targets",
   "value": "44 points",
   "who": "Ewa",
   "at": 1796328097185,
   "options": {
    "bullOff": "off",
    "targets": 20
   },
   "chase": [
    {
     "who": "Zosia",
     "value": "41 points"
    },
    {
     "who": "Ola",
     "value": "37 points"
    }
   ],
   "coop": false,
   "minPlayers": 1,
   "maxPlayers": 1
  },
  {
   "game": "catch40",
   "key": "catch40",
   "label": "Catch 40 · 40 targets",
   "title": "Catch 40",
   "sub": "40 targets",
   "value": "88 points",
   "who": "Ewa",
   "at": 1796392897186,
   "options": {
    "bullOff": "off",
    "targets": 40
   },
   "chase": [
    {
     "who": "Zosia",
     "value": "85 points"
    },
    {
     "who": "Ola",
     "value": "81 points"
    }
   ],
   "coop": false,
   "minPlayers": 1,
   "maxPlayers": 1
  },
  {
   "game": "bobs27",
   "key": "bobs27",
   "label": "Bob's 27",
   "title": "Bob's 27",
   "sub": "",
   "value": "186 points",
   "who": "Ewa",
   "at": 1796457697187,
   "options": {
    "bullOff": "off",
    "target": "doubles"
   },
   "chase": [
    {
     "who": "Zosia",
     "value": "159 points"
    },
    {
     "who": "Ola",
     "value": "123 points"
    }
   ],
   "coop": false,
   "minPlayers": 1,
   "maxPlayers": 1
  },
  {
   "game": "bobs27",
   "key": "bobs27:singles",
   "label": "Bob's 27 · Singles",
   "title": "Bob's 27",
   "sub": "Singles",
   "value": "412 points",
   "who": "Ewa",
   "at": 1796522497187,
   "options": {
    "bullOff": "off",
    "target": "singles"
   },
   "chase": [
    {
     "who": "Zosia",
     "value": "385 points"
    },
    {
     "who": "Ola",
     "value": "349 points"
    }
   ],
   "coop": false,
   "minPlayers": 1,
   "maxPlayers": 1
  },
  {
   "game": "cricket",
   "key": "cricket:solo",
   "label": "Cricket · Solo",
   "title": "Cricket",
   "sub": "Solo",
   "value": "38 darts",
   "who": "Ewa",
   "at": 1796587297188,
   "options": {
    "mode": "standard",
    "bullOff": "off",
    "sectors": "classic"
   },
   "chase": [
    {
     "who": "Zosia",
     "value": "41 darts"
    },
    {
     "who": "Ola",
     "value": "45 darts"
    }
   ],
   "coop": false,
   "minPlayers": 1,
   "maxPlayers": 1
  },
  {
   "game": "cricket",
   "key": "cricket:solo:random",
   "label": "Cricket · Solo · Random",
   "title": "Cricket",
   "sub": "Solo · Random",
   "value": "44 darts",
   "who": "Ewa",
   "at": 1796652097188,
   "options": {
    "mode": "standard",
    "bullOff": "off",
    "sectors": "random"
   },
   "chase": [
    {
     "who": "Zosia",
     "value": "47 darts"
    },
    {
     "who": "Ola",
     "value": "51 darts"
    }
   ],
   "coop": false,
   "minPlayers": 1,
   "maxPlayers": 1
  },
  {
   "game": "shanghai",
   "key": "shanghai:solo:7",
   "label": "Shanghai · Solo · 7 rounds",
   "title": "Shanghai",
   "sub": "Solo · 7 rounds",
   "value": "112 points",
   "who": "Ewa",
   "at": 1796716897190,
   "options": {
    "rounds": 7,
    "bullOff": "off"
   },
   "chase": [
    {
     "who": "Zosia",
     "value": "106 points"
    },
    {
     "who": "Ola",
     "value": "98 points"
    }
   ],
   "coop": false,
   "minPlayers": 1,
   "maxPlayers": 1
  },
  {
   "game": "shanghai",
   "key": "shanghai:solo:20",
   "label": "Shanghai · Solo · 20 rounds",
   "title": "Shanghai",
   "sub": "Solo · 20 rounds",
   "value": "418 points",
   "who": "Ewa",
   "at": 1796781697192,
   "options": {
    "rounds": 20,
    "bullOff": "off"
   },
   "chase": [
    {
     "who": "Zosia",
     "value": "403 points"
    },
    {
     "who": "Ola",
     "value": "383 points"
    }
   ],
   "coop": false,
   "minPlayers": 1,
   "maxPlayers": 1
  }
 ],
 "/api/lobby/records?top=1": [
  {
   "game": "atc",
   "key": "atc:any:skips",
   "label": "ATC · Any · Skips · 1–20",
   "title": "ATC",
   "sub": "Any · Skips · 1–20",
   "value": "21 darts",
   "who": "Ania",
   "at": 1797256897292,
   "options": {
    "order": "numeric",
    "target": "any",
    "skips": true,
    "coop": false,
    "bullOff": "off"
   },
   "chase": [
    {
     "who": "Ewa",
     "value": "24 darts"
    },
    {
     "who": "Bartek",
     "value": "24 darts"
    }
   ],
   "coop": false,
   "minPlayers": 1,
   "maxPlayers": 1
  },
  {
   "game": "atc",
   "key": "atc:any:noskips",
   "label": "ATC · Any · No skips · 1–20",
   "title": "ATC",
   "sub": "Any · No skips · 1–20",
   "value": "34 darts",
   "who": "Ewa",
   "at": 1794902497169,
   "options": {
    "order": "numeric",
    "target": "any",
    "skips": false,
    "coop": false,
    "bullOff": "off"
   },
   "chase": [
    {
     "who": "Zosia",
     "value": "37 darts"
    },
    {
     "who": "Ola",
     "value": "41 darts"
    }
   ],
   "coop": false,
   "minPlayers": 1,
   "maxPlayers": 1
  },
  {
   "game": "atc",
   "key": "atc:any:noskips:coop",
   "label": "ATC · Any · No skips · Co-op · 1–20",
   "title": "ATC",
   "sub": "Any · No skips · Co-op · 1–20",
   "value": "30 darts",
   "who": "Ewa & Tomek",
   "at": 1794967297170,
   "options": {
    "order": "numeric",
    "target": "any",
    "skips": false,
    "coop": true,
    "bullOff": "off"
   },
   "chase": [
    {
     "who": "Zosia & Kuba",
     "value": "33 darts"
    },
    {
     "who": "Ola & Bartek",
     "value": "37 darts"
    }
   ],
   "coop": true,
   "minPlayers": 2,
   "maxPlayers": 8
  },
  {
   "game": "atc",
   "key": "atc:any:skips:coop",
   "label": "ATC · Any · Skips · Co-op · 1–20",
   "title": "ATC",
   "sub": "Any · Skips · Co-op · 1–20",
   "value": "20 darts",
   "who": "Ewa & Tomek",
   "at": 1794837697169,
   "options": {
    "order": "numeric",
    "target": "any",
    "skips": true,
    "coop": true,
    "bullOff": "off"
   },
   "chase": [
    {
     "who": "Zosia & Kuba",
     "value": "23 darts"
    },
    {
     "who": "Ola & Bartek",
     "value": "27 darts"
    }
   ],
   "coop": true,
   "minPlayers": 2,
   "maxPlayers": 8
  },
  {
   "game": "atc",
   "key": "atc:doubles",
   "label": "ATC · Doubles · 1–20",
   "title": "ATC",
   "sub": "Doubles · 1–20",
   "value": "58 darts",
   "who": "Ewa",
   "at": 1795032097170,
   "options": {
    "order": "numeric",
    "target": "doubles",
    "skips": true,
    "coop": false,
    "bullOff": "off"
   },
   "chase": [
    {
     "who": "Zosia",
     "value": "61 darts"
    },
    {
     "who": "Ola",
     "value": "65 darts"
    }
   ],
   "coop": false,
   "minPlayers": 1,
   "maxPlayers": 1
  },
  {
   "game": "atc",
   "key": "atc:doubles:coop",
   "label": "ATC · Doubles · Co-op · 1–20",
   "title": "ATC",
   "sub": "Doubles · Co-op · 1–20",
   "value": "54 darts",
   "who": "Ewa & Tomek",
   "at": 1795096897171,
   "options": {
    "order": "numeric",
    "target": "doubles",
    "skips": true,
    "coop": true,
    "bullOff": "off"
   },
   "chase": [
    {
     "who": "Zosia & Kuba",
     "value": "57 darts"
    },
    {
     "who": "Ola & Bartek",
     "value": "61 darts"
    }
   ],
   "coop": true,
   "minPlayers": 2,
   "maxPlayers": 8
  },
  {
   "game": "atc",
   "key": "atc:trebles",
   "label": "ATC · Trebles · 1–20",
   "title": "ATC",
   "sub": "Trebles · 1–20",
   "value": "66 darts",
   "who": "Ewa",
   "at": 1795161697172,
   "options": {
    "order": "numeric",
    "target": "trebles",
    "skips": true,
    "coop": false,
    "bullOff": "off"
   },
   "chase": [
    {
     "who": "Zosia",
     "value": "69 darts"
    },
    {
     "who": "Ola",
     "value": "73 darts"
    }
   ],
   "coop": false,
   "minPlayers": 1,
   "maxPlayers": 1
  },
  {
   "game": "atc",
   "key": "atc:trebles:coop",
   "label": "ATC · Trebles · Co-op · 1–20",
   "title": "ATC",
   "sub": "Trebles · Co-op · 1–20",
   "value": "62 darts",
   "who": "Ewa & Tomek",
   "at": 1795226497173,
   "options": {
    "order": "numeric",
    "target": "trebles",
    "skips": true,
    "coop": true,
    "bullOff": "off"
   },
   "chase": [
    {
     "who": "Zosia & Kuba",
     "value": "65 darts"
    },
    {
     "who": "Ola & Bartek",
     "value": "69 darts"
    }
   ],
   "coop": true,
   "minPlayers": 2,
   "maxPlayers": 8
  },
  {
   "game": "121",
   "key": "121:v3:norefill:solo",
   "label": "121 · 3 visits · No refill",
   "title": "121",
   "sub": "3 visits · No refill",
   "value": "Target 132",
   "who": "Ewa",
   "at": 1795809697180,
   "options": {
    "visits": 3,
    "refill": false,
    "bullOff": "off"
   },
   "chase": [
    {
     "who": "Zosia",
     "value": "Target 129"
    },
    {
     "who": "Ola",
     "value": "Target 125"
    }
   ],
   "coop": false,
   "minPlayers": 1,
   "maxPlayers": 1
  },
  {
   "game": "121",
   "key": "121:v3:norefill:coop",
   "label": "121 · 3 visits · No refill · Co-op",
   "title": "121",
   "sub": "3 visits · No refill · Co-op",
   "value": "Target 137",
   "who": "Ewa & Tomek",
   "at": 1795874497181,
   "options": {
    "visits": 3,
    "refill": false,
    "bullOff": "off"
   },
   "chase": [
    {
     "who": "Zosia & Kuba",
     "value": "Target 134"
    },
    {
     "who": "Ola & Bartek",
     "value": "Target 130"
    }
   ],
   "coop": true,
   "minPlayers": 2,
   "maxPlayers": 8
  },
  {
   "game": "121",
   "key": "121:v3:refill:solo",
   "label": "121 · 3 visits · Refill lives",
   "title": "121",
   "sub": "3 visits · Refill lives",
   "value": "Target 139",
   "who": "Ewa",
   "at": 1795680097179,
   "options": {
    "visits": 3,
    "refill": true,
    "bullOff": "off"
   },
   "chase": [
    {
     "who": "Zosia",
     "value": "Target 136"
    },
    {
     "who": "Ola",
     "value": "Target 132"
    }
   ],
   "coop": false,
   "minPlayers": 1,
   "maxPlayers": 1
  },
  {
   "game": "121",
   "key": "121:v3:refill:coop",
   "label": "121 · 3 visits · Refill lives · Co-op",
   "title": "121",
   "sub": "3 visits · Refill lives · Co-op",
   "value": "Target 144",
   "who": "Ewa & Tomek",
   "at": 1795744897180,
   "options": {
    "visits": 3,
    "refill": true,
    "bullOff": "off"
   },
   "chase": [
    {
     "who": "Zosia & Kuba",
     "value": "Target 141"
    },
    {
     "who": "Ola & Bartek",
     "value": "Target 137"
    }
   ],
   "coop": true,
   "minPlayers": 2,
   "maxPlayers": 8
  },
  {
   "game": "121",
   "key": "121:v4:norefill:solo",
   "label": "121 · 4 visits · No refill",
   "title": "121",
   "sub": "4 visits · No refill",
   "value": "Target 139",
   "who": "Ewa",
   "at": 1796068897183,
   "options": {
    "visits": 4,
    "refill": false,
    "bullOff": "off"
   },
   "chase": [
    {
     "who": "Zosia",
     "value": "Target 136"
    },
    {
     "who": "Ola",
     "value": "Target 132"
    }
   ],
   "coop": false,
   "minPlayers": 1,
   "maxPlayers": 1
  },
  {
   "game": "121",
   "key": "121:v4:norefill:coop",
   "label": "121 · 4 visits · No refill · Co-op",
   "title": "121",
   "sub": "4 visits · No refill · Co-op",
   "value": "Target 144",
   "who": "Ewa & Tomek",
   "at": 1796133697184,
   "options": {
    "visits": 4,
    "refill": false,
    "bullOff": "off"
   },
   "chase": [
    {
     "who": "Zosia & Kuba",
     "value": "Target 141"
    },
    {
     "who": "Ola & Bartek",
     "value": "Target 137"
    }
   ],
   "coop": true,
   "minPlayers": 2,
   "maxPlayers": 8
  },
  {
   "game": "121",
   "key": "121:v4:refill:solo",
   "label": "121 · 4 visits · Refill lives",
   "title": "121",
   "sub": "4 visits · Refill lives",
   "value": "Target 146",
   "who": "Ewa",
   "at": 1795939297182,
   "options": {
    "visits": 4,
    "refill": true,
    "bullOff": "off"
   },
   "chase": [
    {
     "who": "Zosia",
     "value": "Target 143"
    },
    {
     "who": "Ola",
     "value": "Target 139"
    }
   ],
   "coop": false,
   "minPlayers": 1,
   "maxPlayers": 1
  },
  {
   "game": "121",
   "key": "121:v4:refill:coop",
   "label": "121 · 4 visits · Refill lives · Co-op",
   "title": "121",
   "sub": "4 visits · Refill lives · Co-op",
   "value": "Target 151",
   "who": "Ewa & Tomek",
   "at": 1796004097182,
   "options": {
    "visits": 4,
    "refill": true,
    "bullOff": "off"
   },
   "chase": [
    {
     "who": "Zosia & Kuba",
     "value": "Target 148"
    },
    {
     "who": "Ola & Bartek",
     "value": "Target 144"
    }
   ],
   "coop": true,
   "minPlayers": 2,
   "maxPlayers": 8
  },
  {
   "game": "fullboard",
   "key": "fullboard:any",
   "label": "Full Board · Any",
   "title": "Full Board",
   "sub": "Any",
   "value": "48 darts",
   "who": "Ewa",
   "at": 1795291297174,
   "options": {
    "target": "any",
    "coop": false,
    "bullOff": "off"
   },
   "chase": [
    {
     "who": "Zosia",
     "value": "51 darts"
    },
    {
     "who": "Ola",
     "value": "55 darts"
    }
   ],
   "coop": false,
   "minPlayers": 1,
   "maxPlayers": 1
  },
  {
   "game": "fullboard",
   "key": "fullboard:any:coop",
   "label": "Full Board · Any · Co-op",
   "title": "Full Board",
   "sub": "Any · Co-op",
   "value": "42 darts",
   "who": "Ewa & Tomek",
   "at": 1795356097175,
   "options": {
    "target": "any",
    "coop": true,
    "bullOff": "off"
   },
   "chase": [
    {
     "who": "Zosia & Kuba",
     "value": "45 darts"
    },
    {
     "who": "Ola & Bartek",
     "value": "49 darts"
    }
   ],
   "coop": true,
   "minPlayers": 2,
   "maxPlayers": 8
  },
  {
   "game": "fullboard",
   "key": "fullboard:doubles",
   "label": "Full Board · Doubles",
   "title": "Full Board",
   "sub": "Doubles",
   "value": "92 darts",
   "who": "Ewa",
   "at": 1795420897176,
   "options": {
    "target": "doubles",
    "coop": false,
    "bullOff": "off"
   },
   "chase": [
    {
     "who": "Zosia",
     "value": "95 darts"
    },
    {
     "who": "Ola",
     "value": "99 darts"
    }
   ],
   "coop": false,
   "minPlayers": 1,
   "maxPlayers": 1
  },
  {
   "game": "fullboard",
   "key": "fullboard:doubles:coop",
   "label": "Full Board · Doubles · Co-op",
   "title": "Full Board",
   "sub": "Doubles · Co-op",
   "value": "86 darts",
   "who": "Ewa & Tomek",
   "at": 1795485697177,
   "options": {
    "target": "doubles",
    "coop": true,
    "bullOff": "off"
   },
   "chase": [
    {
     "who": "Zosia & Kuba",
     "value": "89 darts"
    },
    {
     "who": "Ola & Bartek",
     "value": "93 darts"
    }
   ],
   "coop": true,
   "minPlayers": 2,
   "maxPlayers": 8
  },
  {
   "game": "fullboard",
   "key": "fullboard:trebles",
   "label": "Full Board · Trebles",
   "title": "Full Board",
   "sub": "Trebles",
   "value": "104 darts",
   "who": "Ewa",
   "at": 1795550497178,
   "options": {
    "target": "trebles",
    "coop": false,
    "bullOff": "off"
   },
   "chase": [
    {
     "who": "Zosia",
     "value": "107 darts"
    },
    {
     "who": "Ola",
     "value": "111 darts"
    }
   ],
   "coop": false,
   "minPlayers": 1,
   "maxPlayers": 1
  },
  {
   "game": "fullboard",
   "key": "fullboard:trebles:coop",
   "label": "Full Board · Trebles · Co-op",
   "title": "Full Board",
   "sub": "Trebles · Co-op",
   "value": "98 darts",
   "who": "Ewa & Tomek",
   "at": 1795615297179,
   "options": {
    "target": "trebles",
    "coop": true,
    "bullOff": "off"
   },
   "chase": [
    {
     "who": "Zosia & Kuba",
     "value": "101 darts"
    },
    {
     "who": "Ola & Bartek",
     "value": "105 darts"
    }
   ],
   "coop": true,
   "minPlayers": 2,
   "maxPlayers": 8
  },
  {
   "game": "catch40",
   "key": "catch40:5",
   "label": "Catch 40 · 5 targets",
   "title": "Catch 40",
   "sub": "5 targets",
   "value": "11 points",
   "who": "Ewa",
   "at": 1796198497184,
   "options": {
    "bullOff": "off",
    "targets": 5
   },
   "chase": [
    {
     "who": "Zosia",
     "value": "8 points"
    },
    {
     "who": "Ola",
     "value": "4 points"
    }
   ],
   "coop": false,
   "minPlayers": 1,
   "maxPlayers": 1
  },
  {
   "game": "catch40",
   "key": "catch40:10",
   "label": "Catch 40 · 10 targets",
   "title": "Catch 40",
   "sub": "10 targets",
   "value": "22 points",
   "who": "Ewa",
   "at": 1796263297185,
   "options": {
    "bullOff": "off",
    "targets": 10
   },
   "chase": [
    {
     "who": "Zosia",
     "value": "19 points"
    },
    {
     "who": "Ola",
     "value": "15 points"
    }
   ],
   "coop": false,
   "minPlayers": 1,
   "maxPlayers": 1
  },
  {
   "game": "catch40",
   "key": "catch40:20",
   "label": "Catch 40 · 20 targets",
   "title": "Catch 40",
   "sub": "20 targets",
   "value": "44 points",
   "who": "Ewa",
   "at": 1796328097185,
   "options": {
    "bullOff": "off",
    "targets": 20
   },
   "chase": [
    {
     "who": "Zosia",
     "value": "41 points"
    },
    {
     "who": "Ola",
     "value": "37 points"
    }
   ],
   "coop": false,
   "minPlayers": 1,
   "maxPlayers": 1
  },
  {
   "game": "catch40",
   "key": "catch40",
   "label": "Catch 40 · 40 targets",
   "title": "Catch 40",
   "sub": "40 targets",
   "value": "88 points",
   "who": "Ewa",
   "at": 1796392897186,
   "options": {
    "bullOff": "off",
    "targets": 40
   },
   "chase": [
    {
     "who": "Zosia",
     "value": "85 points"
    },
    {
     "who": "Ola",
     "value": "81 points"
    }
   ],
   "coop": false,
   "minPlayers": 1,
   "maxPlayers": 1
  },
  {
   "game": "bobs27",
   "key": "bobs27",
   "label": "Bob's 27",
   "title": "Bob's 27",
   "sub": "",
   "value": "186 points",
   "who": "Ewa",
   "at": 1796457697187,
   "options": {
    "bullOff": "off",
    "target": "doubles"
   },
   "chase": [
    {
     "who": "Zosia",
     "value": "159 points"
    },
    {
     "who": "Ola",
     "value": "123 points"
    }
   ],
   "coop": false,
   "minPlayers": 1,
   "maxPlayers": 1
  },
  {
   "game": "bobs27",
   "key": "bobs27:singles",
   "label": "Bob's 27 · Singles",
   "title": "Bob's 27",
   "sub": "Singles",
   "value": "412 points",
   "who": "Ewa",
   "at": 1796522497187,
   "options": {
    "bullOff": "off",
    "target": "singles"
   },
   "chase": [
    {
     "who": "Zosia",
     "value": "385 points"
    },
    {
     "who": "Ola",
     "value": "349 points"
    }
   ],
   "coop": false,
   "minPlayers": 1,
   "maxPlayers": 1
  },
  {
   "game": "cricket",
   "key": "cricket:solo",
   "label": "Cricket · Solo",
   "title": "Cricket",
   "sub": "Solo",
   "value": "38 darts",
   "who": "Ewa",
   "at": 1796587297188,
   "options": {
    "mode": "standard",
    "bullOff": "off",
    "sectors": "classic"
   },
   "chase": [
    {
     "who": "Zosia",
     "value": "41 darts"
    },
    {
     "who": "Ola",
     "value": "45 darts"
    }
   ],
   "coop": false,
   "minPlayers": 1,
   "maxPlayers": 1
  },
  {
   "game": "cricket",
   "key": "cricket:solo:random",
   "label": "Cricket · Solo · Random",
   "title": "Cricket",
   "sub": "Solo · Random",
   "value": "44 darts",
   "who": "Ewa",
   "at": 1796652097188,
   "options": {
    "mode": "standard",
    "bullOff": "off",
    "sectors": "random"
   },
   "chase": [
    {
     "who": "Zosia",
     "value": "47 darts"
    },
    {
     "who": "Ola",
     "value": "51 darts"
    }
   ],
   "coop": false,
   "minPlayers": 1,
   "maxPlayers": 1
  },
  {
   "game": "shanghai",
   "key": "shanghai:solo:7",
   "label": "Shanghai · Solo · 7 rounds",
   "title": "Shanghai",
   "sub": "Solo · 7 rounds",
   "value": "112 points",
   "who": "Ewa",
   "at": 1796716897190,
   "options": {
    "rounds": 7,
    "bullOff": "off"
   },
   "chase": [
    {
     "who": "Zosia",
     "value": "106 points"
    },
    {
     "who": "Ola",
     "value": "98 points"
    }
   ],
   "coop": false,
   "minPlayers": 1,
   "maxPlayers": 1
  },
  {
   "game": "shanghai",
   "key": "shanghai:solo:20",
   "label": "Shanghai · Solo · 20 rounds",
   "title": "Shanghai",
   "sub": "Solo · 20 rounds",
   "value": "418 points",
   "who": "Ewa",
   "at": 1796781697192,
   "options": {
    "rounds": 20,
    "bullOff": "off"
   },
   "chase": [
    {
     "who": "Zosia",
     "value": "403 points"
    },
    {
     "who": "Ola",
     "value": "383 points"
    }
   ],
   "coop": false,
   "minPlayers": 1,
   "maxPlayers": 1
  }
 ]
};
