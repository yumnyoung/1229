
// 캔버스 가져오기
const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

// 게임 화면의 기본 해상도
canvas.width = 360;
canvas.height = 420;

// 픽셀이 흐려지지 않도록 설정
ctx.imageSmoothingEnabled = false;

// 애니메이션 관련 변수
let groundOffset = 0;
let animationStart = null;

// 부산 날씨 데이터
let currentWeather = {
    type: "clear",
    temperature: null,
    code: 0
};

// 날씨 테스트 모드
// null이면 실제 날씨 사용
const TEST_WEATHER = null;

// 날씨 코드 변환
function getWeatherType(code) {

    if (code === 0) return "clear";

    if (code >= 1 && code <= 3) {
        return "cloudy";
    }

    if (code === 45 || code === 48) {
        return "fog";
    }

    if (
        (code >= 71 && code <= 77) ||
        code === 85 ||
        code === 86
    ) {
        return "snow";
    }

    if (code >= 95) {
        return "thunder";
    }

    if (
        (code >= 51 && code <= 67) ||
        (code >= 80 && code <= 82)
    ) {
        return "rain";
    }

    return "clear";
}

// 현재 적용할 날씨
function getActiveWeather() {

    return TEST_WEATHER ?? currentWeather.type;
}

// 날씨 정보 화면 표시
function updateWeatherUI() {

    const weatherTypes = {

        clear: ["☀️", "맑음"],
        cloudy: ["☁️", "흐림"],
        rain: ["🌧️", "비"],
        snow: ["❄️", "눈"],
        fog: ["🌫️", "안개"],
        thunder: ["⛈️", "천둥번개"]
    };

    const type = getActiveWeather();

    const [icon, text] = weatherTypes[type];

    document.getElementById("weatherIcon").textContent =
        icon;

    document.getElementById("weatherText").textContent =
        `부산 · ${text}`;

    document.getElementById("weatherTemperature").textContent =
        currentWeather.temperature === null
            ? "--°C"
            : `${Math.round(currentWeather.temperature)}°C`;
}

// 실제 부산 날씨 가져오기
async function fetchWeather() {

    try {

        const url =
            "https://api.open-meteo.com/v1/forecast" +
            "?latitude=35.1796" +
            "&longitude=129.0756" +
            "&current=temperature_2m,weather_code" +
            "&timezone=Asia%2FSeoul";

        const response = await fetch(url);

        if (!response.ok) {
            throw new Error("날씨 조회 실패");
        }

        const data = await response.json();

        currentWeather = {
            type: getWeatherType(
                data.current.weather_code
            ),
            temperature: data.current.temperature_2m,
            code: data.current.weather_code
        };

        updateWeatherUI();

    } catch (error) {

        console.warn("날씨 정보 조회 실패:", error);

        if (currentWeather.temperature === null) {

            document.getElementById("weatherText").textContent =
                "날씨 정보 없음";
        }
    }
}

// 시간대별 배경 색상
const skyThemes = {

    dawn: {
        top: "#737FAE",
        bottom: "#FFD0AD",
        mountain: "#8D8BA9",
        tree: "#687F83",
        leaf: "#94A6A0",
        trunk: "#80665F"
    },

    morning: {
        top: "#8CC5EC",
        bottom: "#FFE6B8",
        mountain: "#94B6C0",
        tree: "#609D78",
        leaf: "#9BCB91",
        trunk: "#8B624B"
    },

    day: {
        top: "#619CD9",
        bottom: "#B4DEF5",
        mountain: "#8AB6D4",
        tree: "#4E946F",
        leaf: "#80BD89",
        trunk: "#8B624B"
    },

    sunset: {
        top: "#9274B0",
        bottom: "#FFB18B",
        mountain: "#997D9D",
        tree: "#817C69",
        leaf: "#B1A080",
        trunk: "#805A50"
    },

    evening: {
        top: "#34375F",
        bottom: "#B08CAA",
        mountain: "#575679",
        tree: "#455F68",
        leaf: "#657D82",
        trunk: "#594958"
    },

    night: {
        top: "#10152F",
        bottom: "#53618A",
        mountain: "#303C61",
        tree: "#394E59",
        leaf: "#506675",
        trunk: "#494252"
    }
};

// 테스트용 시간
// null이면 실제 한국 시간 사용
const TEST_HOUR = null;

// 현재 한국 시간 가져오기
function getKoreanHour() {

    if (TEST_HOUR !== null) {
        return TEST_HOUR;
    }

    return Number(
        new Intl.DateTimeFormat("en-GB", {
            timeZone: "Asia/Seoul",
            hour: "2-digit",
            hourCycle: "h23"
        }).format(new Date())
    );
}

// 현재 시간대 확인
function getTimePeriod() {

    const hour = getKoreanHour();

    if (hour >= 5 && hour < 7) return "dawn";
    if (hour >= 7 && hour < 10) return "morning";
    if (hour >= 10 && hour < 16) return "day";
    if (hour >= 16 && hour < 18) return "sunset";
    if (hour >= 18 && hour < 20) return "evening";

    return "night";
}

// 구름 그리기
function drawCloud(x, y, scale = 1) {

    ctx.save();

    ctx.translate(x, y);
    ctx.scale(scale, scale);

    // 구름 그림자
    ctx.fillStyle = "#DCEBFA";

    ctx.fillRect(0, 12, 64, 12);
    ctx.fillRect(8, 4, 48, 20);
    ctx.fillRect(20, 0, 24, 24);

    // 구름 밝은 부분
    ctx.fillStyle = "#FFFFFF";

    ctx.fillRect(0, 10, 64, 10);
    ctx.fillRect(8, 2, 48, 18);
    ctx.fillRect(20, -4, 24, 24);

    ctx.restore();
}

// 멀리 보이는 산
function drawMountains(theme) {

    const mountains = [
        { x: -30, y: 340, w: 120, h: 60 },
        { x: 50, y: 320, w: 150, h: 80 },
        { x: 170, y: 335, w: 130, h: 65 },
        { x: 270, y: 315, w: 120, h: 85 }
    ];

    ctx.fillStyle = theme.mountain;

    mountains.forEach(mountain => {

        // 계단 형태로 픽셀 산 그리기
        for (let i = 0; i < 10; i++) {

            const width = mountain.w * (1 - i / 10);

            ctx.fillRect(
                mountain.x + (mountain.w - width) / 2,
                mountain.y + mountain.h - (i + 1) * mountain.h / 10,
                width,
                mountain.h / 10 + 1
            );
        }
    });
}

// 픽셀 나무
function drawTree(x, y, scale = 1, theme = skyThemes.day) {

    ctx.save();

    ctx.translate(x, y);
    ctx.scale(scale, scale);

    // 나무 기둥
    ctx.fillStyle = theme.trunk;
    ctx.fillRect(13, 20, 6, 23);

    // 나뭇잎
    ctx.fillStyle = theme.tree;
    ctx.fillRect(4, 8, 24, 22);
    ctx.fillRect(0, 14, 32, 10);
    ctx.fillRect(10, 2, 12, 32);

    // 밝은 나뭇잎
    ctx.fillStyle = theme.leaf;
    ctx.fillRect(5, 9, 17, 12);
    ctx.fillRect(10, 3, 12, 10);

    ctx.restore();
}

// 시간대에 따라 해 또는 달 그리기
function drawSunAndMoon(period, theme, elapsed) {

    const isNight =
        period === "night" || period === "evening";

    if (isNight) {

        // 반짝이는 별
        for (let i = 0; i < 55; i++) {

            const x = (i * 79 + 13) % 360;
            const y = (i * 53 + 19) % 300;

            ctx.globalAlpha =
                0.5 + Math.sin(elapsed / 600 + i) * 0.4;

            ctx.fillStyle = "#FFF3C4";

            const size = i % 7 === 0 ? 3 : 2;

            ctx.fillRect(x, y, size, size);
        }

        ctx.globalAlpha = 1;

        // 달
        ctx.fillStyle = "#FFF1BC";
        ctx.fillRect(285, 45, 30, 38);
        ctx.fillRect(279, 51, 42, 26);

        // 초승달 모양
        ctx.fillStyle = theme.top;
        ctx.fillRect(298, 39, 28, 32);

    } else {

        // 시간대별 태양 위치
        const positions = {

            dawn: { x: 45, y: 290 },
            morning: { x: 70, y: 130 },
            day: { x: 285, y: 55 },
            sunset: { x: 285, y: 280 }
        };

        const { x, y } = positions[period];

        // 태양 주변 빛
        const glow = ctx.createRadialGradient(
            x, y, 5,
            x, y, 65
        );

        glow.addColorStop(
            0, "rgba(255,220,140,0.5)"
        );

        glow.addColorStop(
            1, "rgba(255,220,140,0)"
        );

        ctx.fillStyle = glow;
        ctx.fillRect(x - 65, y - 65, 130, 130);

        // 픽셀 태양
        ctx.fillStyle = "#FFF1B4";

        ctx.fillRect(x - 15, y - 20, 30, 40);
        ctx.fillRect(x - 20, y - 15, 40, 30);
    }
}

// 빗방울 데이터
const rainParticles = Array.from(
    { length: 100 },
    () => ({
        x: Math.random() * 360,
        y: Math.random() * 420,
        speed: 250 + Math.random() * 200,
        length: 8 + Math.random() * 10
    })
);

// 눈송이 데이터
const snowParticles = Array.from(
    { length: 65 },
    () => ({
        x: Math.random() * 360,
        y: Math.random() * 420,
        speed: 15 + Math.random() * 30,
        size: 2 + Math.random() * 3,
        phase: Math.random() * Math.PI * 2
    })
);

// 날씨 효과
function drawWeather(elapsed) {

    const weather = getActiveWeather();

    const time = elapsed / 1000;

    ctx.save();

    // 흐림, 비, 눈, 천둥번개
    if (
        ["cloudy", "rain", "snow", "thunder"]
            .includes(weather)
    ) {

        ctx.fillStyle =
            weather === "thunder"
                ? "rgba(20,25,45,0.4)"
                : "rgba(80,90,110,0.18)";

        ctx.fillRect(
            0, 0,
            canvas.width,
            canvas.height
        );
    }

    // 비
    if (weather === "rain" || weather === "thunder") {

        ctx.strokeStyle = "rgba(190,220,255,0.65)";
        ctx.lineWidth = 1.5;

        ctx.beginPath();

        rainParticles.forEach(drop => {

            const x =
                ((drop.x - time * 45) % 360 + 360) % 360;

            const y =
                (drop.y + time * drop.speed) % 420;

            ctx.moveTo(x, y);

            ctx.lineTo(
                x - 4,
                y + drop.length
            );
        });

        ctx.stroke();

        // 바닥 웅덩이
        ctx.fillStyle = "rgba(130,180,220,0.5)";

        ctx.fillRect(30, 394, 35, 4);
        ctx.fillRect(150, 396, 45, 3);
        ctx.fillRect(270, 393, 40, 4);
    }

    // 눈
    if (weather === "snow") {

        ctx.fillStyle = "#FFFFFF";

        snowParticles.forEach(flake => {

            const x =
                flake.x +
                Math.sin(time + flake.phase) * 15;

            const y =
                (flake.y + time * flake.speed) % 420;

            ctx.fillRect(
                x, y,
                flake.size,
                flake.size
            );
        });

        // 바닥에 쌓인 눈
        ctx.fillStyle = "#E5F0FF";

        ctx.fillRect(0, 396, 360, 4);

        for (let x = 0; x < 360; x += 12) {

            ctx.fillRect(
                x,
                393 + (x % 5),
                8,
                5
            );
        }
    }

    // 안개
    if (weather === "fog") {

        const fog = ctx.createLinearGradient(
            0, 150, 0, 400
        );

        fog.addColorStop(0, "rgba(220,230,240,0)");

        fog.addColorStop(
            0.6, "rgba(220,230,240,0.5)"
        );

        fog.addColorStop(
            1, "rgba(220,230,240,0.25)"
        );

        ctx.fillStyle = fog;

        ctx.fillRect(0, 150, 360, 250);
    }

    // 천둥번개
    if (weather === "thunder") {

        const flash = elapsed % 8000;

        if (flash < 150) {

            ctx.fillStyle =
                "rgba(255,255,255,0.45)";

            ctx.fillRect(
                0, 0,
                canvas.width,
                canvas.height
            );
        }

        drawLightning(elapsed);
    }

    ctx.restore();
}

// 날짜별 풍경 테스트
// null이면 실제 날짜 사용
const TEST_LANDSCAPE = null;

// 날짜별 여행 장소
function getLandscape() {

    if (TEST_LANDSCAPE !== null) {
        return TEST_LANDSCAPE;
    }

    const today = getToday().slice(5);

    const landscapes = {

        "12-24": "forest",
        "12-25": "christmas",
        "12-26": "strawberry",
        "12-27": "jelly",
        "12-28": "coffee",
        "12-29": "birthday"

    };

    return landscapes[today] ?? "forest";
}

// 크리스마스 트리
function drawChristmasTree(x, y, elapsed) {

    ctx.save();
    ctx.translate(x, y);

    // 나무 기둥
    ctx.fillStyle = "#80553D";
    ctx.fillRect(25, -18, 10, 18);

    // 트리 모양
    ctx.fillStyle = "#285F49";

    for (let i = 0; i < 3; i++) {

        const width = 30 + i * 16;

        ctx.fillRect(
            30 - width / 2,
            -90 + i * 22,
            width,
            26
        );
    }

    // 밝은 나뭇잎
    ctx.fillStyle = "#478E63";
    ctx.fillRect(20, -88, 12, 20);
    ctx.fillRect(12, -64, 18, 20);
    ctx.fillRect(4, -42, 26, 20);

    // 트리 꼭대기 별
    ctx.fillStyle = "#FFD568";

    ctx.fillRect(27, -106, 6, 18);
    ctx.fillRect(21, -100, 18, 6);
    ctx.fillRect(24, -103, 12, 12);

    // 반짝이는 트리 장식
    const ornaments = [
        [22, -78],
        [36, -67],
        [13, -52],
        [44, -45],
        [23, -30],
        [49, -27]
    ];

    const colors = [
        "#FF8DAA",
        "#FFD568",
        "#A9DFFF"
    ];

    ornaments.forEach(([ox, oy], i) => {

        ctx.globalAlpha =
            0.65 + Math.sin(elapsed / 400 + i) * 0.35;

        ctx.fillStyle = colors[i % 3];

        ctx.fillRect(ox, oy, 6, 6);
    });

    ctx.restore();
}

// 선물 상자
function drawGift(x, y, color, ribbon) {

    ctx.save();
    ctx.translate(x, y);

    ctx.fillStyle = color;
    ctx.fillRect(0, -18, 24, 18);
    ctx.fillRect(-2, -22, 28, 6);

    ctx.fillStyle = ribbon;
    ctx.fillRect(10, -22, 4, 22);
    ctx.fillRect(0, -12, 24, 4);

    // 리본
    ctx.fillRect(4, -28, 8, 6);
    ctx.fillRect(12, -28, 8, 6);

    ctx.restore();
}

// 딸기밭
function drawStrawberryField(x, y) {

    ctx.save();
    ctx.translate(x, y);

    // 흙
    ctx.fillStyle = "#79533D";
    ctx.fillRect(0, -8, 90, 8);

    for (let i = 0; i < 4; i++) {

        const px = 5 + i * 22;

        // 딸기 잎
        ctx.fillStyle = "#4E946F";
        ctx.fillRect(px + 4, -24, 5, 17);
        ctx.fillRect(px - 1, -21, 16, 5);

        ctx.fillStyle = "#80BD89";
        ctx.fillRect(px, -25, 7, 5);
        ctx.fillRect(px + 9, -25, 7, 5);

        // 기존 딸기 픽셀 재사용
        drawStrawberry(px, -19, 1.2);
    }

    ctx.restore();
}

// 젤리 장식
function drawJelly(x, y, color, scale = 1) {

    ctx.save();

    ctx.translate(x, y);
    ctx.scale(scale, scale);

    // 젤리 외곽선
    ctx.fillStyle = "#624A67";
    ctx.fillRect(4, -28, 20, 28);
    ctx.fillRect(0, -20, 28, 16);

    // 젤리 몸통
    ctx.fillStyle = color;
    ctx.fillRect(5, -26, 18, 24);
    ctx.fillRect(2, -18, 24, 12);

    // 젤리 광택
    ctx.fillStyle = "rgba(255,255,255,0.6)";
    ctx.fillRect(7, -23, 4, 10);
    ctx.fillRect(11, -23, 5, 4);

    ctx.restore();
}

// 젤타 마을
function drawJellyVillage(x, y) {

    drawJelly(x, y, "#FF91B2", 1.4);

    drawJelly(x + 40, y, "#A99AEE", 1.1);

    drawJelly(x + 75, y, "#FFD568", 1.6);

    drawJelly(x + 120, y, "#76D9BA", 1.2);
}

// 픽셀 커피 가게
function drawCoffeeShop(x, y, theme) {

    ctx.save();
    ctx.translate(x, y);

    // 건물 외벽
    ctx.fillStyle = "#A97858";
    ctx.fillRect(0, -110, 105, 110);

    ctx.fillStyle = "#EAD2B5";
    ctx.fillRect(5, -105, 95, 105);

    // 지붕
    ctx.fillStyle = "#694737";
    ctx.fillRect(-6, -116, 117, 12);
    ctx.fillRect(0, -123, 105, 7);

    // 간판
    ctx.fillStyle = "#694737";
    ctx.fillRect(10, -98, 85, 23);

    ctx.fillStyle = "#FFF1DC";
    ctx.font = "12px monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("COFFEE", 52, -86);

    // 차양막
    for (let i = 0; i < 7; i++) {

        ctx.fillStyle =
            i % 2 === 0 ? "#B76E59" : "#FFF1DC";

        ctx.fillRect(
            -3 + i * 16,
            -70,
            16,
            15
        );
    }

    // 창문
    ctx.fillStyle = "#694737";
    ctx.fillRect(9, -48, 45, 34);

    ctx.fillStyle = "#FFD58A";
    ctx.fillRect(12, -45, 39, 28);

    ctx.fillStyle = "#694737";
    ctx.fillRect(30, -45, 3, 28);
    ctx.fillRect(12, -33, 39, 3);

    // 출입문
    ctx.fillStyle = "#80553D";
    ctx.fillRect(65, -48, 28, 48);

    ctx.fillStyle = "#C2DCE2";
    ctx.fillRect(69, -44, 20, 25);

    // 문손잡이
    ctx.fillStyle = "#FFD568";
    ctx.fillRect(86, -13, 3, 5);

    ctx.restore();
}

// 날짜별 배경 사물 그리기
function drawDailyLandscape(elapsed, theme) {

    const landscape = getLandscape();

    switch (landscape) {

        case "christmas":

            drawChristmasTree(25, 400, elapsed);
            drawChristmasTree(255, 400, elapsed);

            drawGift(5, 400, "#D95C69", "#FFD568");
            drawGift(90, 400, "#76C9B1", "#FFF1DC");
            drawGift(240, 400, "#A99AEE", "#FFD568");

            break;

        case "strawberry":

            drawStrawberryField(5, 400);
            drawStrawberryField(135, 400);
            drawStrawberryField(265, 400);

            break;

        case "jelly":

            drawJellyVillage(10, 400);
            drawJellyVillage(205, 400);

            break;

        case "coffee":

            drawCoffeeShop(30, 400, theme);
            drawTree(245, 357, 1, theme);

            break;

        case "birthday":

            drawChristmasTree(15, 400, elapsed);
            drawGift(85, 400, "#FF91B2", "#FFD568");
            drawGift(260, 400, "#A99AEE", "#FFF1DC");

            break;

        default:

            // 기존 움직이는 숲 배경
            const treeOffset = (elapsed / 60) % 140;

            for (let x = -140; x < 500; x += 140) {

                drawTree(
                    x - treeOffset,
                    357,
                    1,
                    theme
                );
            }
    }
}

// 별똥별 상태
let shootingStar = null;
let nextShootingStar = 0;

// 별똥별 그리기
function drawShootingStar(elapsed) {

    // 별똥별 생성
    if (!shootingStar && elapsed >= nextShootingStar) {

        shootingStar = {
            x: 180 + Math.random() * 150,
            y: 20 + Math.random() * 60,
            start: elapsed
        };
    }

    if (!shootingStar) return;

    const progress =
        (elapsed - shootingStar.start) / 1200;

    // 별똥별이 사라지면 다음 등장 시간 설정
    if (progress >= 1) {

        shootingStar = null;

        nextShootingStar =
            elapsed + 12000 + Math.random() * 13000;

        return;
    }

    const x = shootingStar.x - progress * 160;
    const y = shootingStar.y + progress * 80;

    ctx.save();

    // 별똥별 꼬리
    for (let i = 16; i >= 0; i--) {

        ctx.globalAlpha =
            (1 - i / 17) * Math.sin(progress * Math.PI);

        ctx.fillStyle =
            i < 3 ? "#FFF5C9" : "#A3C7FF";

        const size = i < 3 ? 4 : 2;

        ctx.fillRect(
            Math.floor(x + i * 4),
            Math.floor(y - i * 2),
            size,
            size
        );
    }

    ctx.restore();
}

// 배경 그리기
function drawBackground(elapsed = 0) {

    // 현재 시간대와 색상 가져오기
    const period = getTimePeriod();
    const theme = skyThemes[period];

    // 시간대별 하늘
    const sky = ctx.createLinearGradient(
        0, 0, 0, canvas.height
    );

    sky.addColorStop(0, theme.top);
    sky.addColorStop(1, theme.bottom);

    ctx.fillStyle = sky;

    ctx.fillRect(
        0, 0,
        canvas.width,
        canvas.height
    );

    // 해, 달, 별
    drawSunAndMoon(period, theme, elapsed);

    // 밤하늘 별똥별
    drawShootingStar(elapsed);

    // 움직이는 구름
    const cloudOffset = (elapsed / 100) % 440;

    ctx.globalAlpha =
        period === "night" || period === "evening"
            ? 0.2
            : 0.8;

    drawCloud(
        440 - cloudOffset,
        55, 0.8
    );

    drawCloud(
        440 - (cloudOffset + 150) % 440,
        100, 0.6
    );

    drawCloud(
        440 - (cloudOffset + 300) % 440,
        35, 1
    );

    ctx.globalAlpha = 1;

    // 산
    drawMountains(theme);

    // 날짜별 여행 장소
    drawDailyLandscape(elapsed, theme);

    // 바닥
    ctx.fillStyle = "#151724";

    ctx.fillRect(
        0, 400,
        canvas.width, 20
    );

    // 움직이는 점선
    ctx.fillStyle = "#76FFD0";

    for (let x = -16; x < canvas.width; x += 16) {

        ctx.fillRect(
            x - groundOffset,
            400,
            8, 5
        );
    }
}

// 천둥호랑이 픽셀 디자인 (16 × 15)
const tiger = [
    ".KOPK......KPOK.",
    ".KOOKKKKKKKKOOK.",
    ".KOOOOKOOKOOOOK.",
    "KOOKOOOOOOOOKOOK",
    "KOOOOOOOOOOOOOOK",
    "KOKOKKOOOOKKOKOK",
    "KOOOWWWWWWWWOOOK",
    ".KOWWWWKKWWWWOK.",
    "..KWWWWPPWWWWK..",
    "...KKKKKKKKKK...",
    "..KOOKKOOKKOOK..",
    "..KOOOOOOOOOOK..",
    "..KOWWWWWWWWOK..",
    "...KOOK..KOOK...",
    "...KKK....KKK..."
];

// 벼락고양이 픽셀 디자인
const cat = [
    "..KK.......KK..",
    "..KPK.....KPK..",
    "..KPPKKKKKPPK..",
    "..KWWWWWWWWWK..",
    ".KWWWWWWWWWWWK.",
    ".KWWKKWWWKKWWK.",
    "KKWWWWWWWWWWWKK",
    ".KPWWWWKKWWPWK.",
    "..KWWWWWWWWWK..",
    "...KKKYYKKKK...",
    "...KWWYYWWWK...",
    "..KWWWWWWWWWK..",
    ".KKWWWWWWWWWK..",
    "KK.KWWK.KWWK...",
    "...KKK...KKK..."
];

// 캐릭터 색상
const palette = {
    K: "#1B1B1B", // 검은색 외곽선
    O: "#FF9B3D", // 호랑이 주황색
    W: "#FFF7E9", // 흰색
    P: "#FF8DAA", // 분홍색
    Y: "#FFD568"  // 노란색 목 장식
};


// 픽셀 배열을 실제 캐릭터로 그리는 함수
function drawSprite(sprite, x, y, scale, colors = palette) {

    sprite.forEach((row, rowIndex) => {

        [...row].forEach((pixel, colIndex) => {

            // 투명한 부분은 그리지 않음
            if (pixel === ".") return;

            const color = colors[pixel];

            if (!color) return;

            ctx.fillStyle = color;

            ctx.fillRect(
                x + colIndex * scale,
                y + rowIndex * scale,
                scale,
                scale
            );
        });
    });
}

// 캐릭터 이름표
function drawNameTag(name, x, y) {

    ctx.font = "12px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    const width = ctx.measureText(name).width + 12;

    // 이름표 배경
    ctx.fillStyle = "rgba(20, 30, 45, 0.65)";

    ctx.fillRect(
        x - width / 2,
        y - 10,
        width,
        20
    );

    // 이름
    ctx.fillStyle = "#FFFFFF";
    ctx.fillText(name, x, y);
}

// 캐릭터의 걷는 동작 생성
function getWalkingSprite(sprite, frame) {

    // 기존 캐릭터 배열 복사
    const walking = [...sprite];

    const feet = walking[walking.length - 1];

    // 발을 번갈아 움직이도록 설정
    if (frame === 0) {
        walking[walking.length - 1] =
            feet.slice(0, 8) +
            ".".repeat(feet.length - 8);
    } else {
        walking[walking.length - 1] =
            ".".repeat(8) +
            feet.slice(8);
    }

    return walking;
}

// 스초생 위에 올라가는 딸기 픽셀
const strawberry = [
    "....RR....",
    "...RRRR...",
    "..RLRRRR..",
    ".RLRRRRRR.",
    ".RRRSRRDR.",
    "RLRRRRRDDR",
    "RRRSRRRDDR",
    "RRRRRSRDDR",
    ".RRRRDDDR.",
    "..RRDDDR..",
    "...RRRR..."
];

// 딸기 색상
const strawberryColors = {
    R: "#E63B35",
    L: "#FF7560",
    D: "#A82328",
    S: "#FFD18A"
};

// 딸기 그리기
function drawStrawberry(x, y, scale) {

    drawSprite(
        strawberry,
        x,
        y,
        scale,
        strawberryColors
    );
}

// 스초생 케이크 그리기
function drawCake(x, y, scale = 1) {

    ctx.save();

    ctx.translate(x, y);
    ctx.scale(scale, scale);

    // 케이크 그림자
    ctx.fillStyle = "rgba(0, 0, 0, 0.15)";
    ctx.fillRect(-3, 57, 86, 5);

    // 케이크 받침
    ctx.fillStyle = "#DCC3A5";
    ctx.fillRect(-5, 51, 90, 7);

    ctx.fillStyle = "#FFF1DB";
    ctx.fillRect(-2, 49, 84, 5);

    // 초콜릿 케이크 외곽선
    ctx.fillStyle = "#43251C";
    ctx.fillRect(0, 16, 80, 35);

    // 초콜릿 케이크 몸통
    ctx.fillStyle = "#75432C";
    ctx.fillRect(2, 18, 76, 31);

    // 초콜릿 크런치 질감
    const chocolateColors = [
        "#4C291E",
        "#9C6241",
        "#603521",
        "#AD7550"
    ];

    for (let i = 0; i < 250; i++) {

        const px = 2 + (i * 37) % 75;
        const py = 18 + (i * 19) % 26;

        ctx.fillStyle =
            chocolateColors[i % chocolateColors.length];

        ctx.fillRect(px, py, 1.5, 1.5);
    }

    // 케이크 윗면
    ctx.fillStyle = "#613522";
    ctx.fillRect(4, 12, 72, 10);

    ctx.fillRect(10, 8, 60, 8);

    // 스초생 특유의 빨간색 띠
    ctx.fillStyle = "#C52E36";
    ctx.fillRect(0, 43, 80, 8);

    ctx.fillStyle = "#E14C50";
    ctx.fillRect(2, 43, 76, 2);

    // 빨간색 띠 로고
    ctx.fillStyle = "#FFB9A6";
    ctx.font = "4px monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    ctx.fillText("TWOSOME", 40, 48);

    // 뒤쪽 딸기
    drawStrawberry(12, -2, 1.4);
    drawStrawberry(27, -7, 1.5);
    drawStrawberry(42, -6, 1.5);
    drawStrawberry(57, -1, 1.4);

    // 앞쪽 딸기
    drawStrawberry(3, 7, 1.5);
    drawStrawberry(18, 4, 1.5);
    drawStrawberry(33, 3, 1.5);
    drawStrawberry(48, 4, 1.5);
    drawStrawberry(63, 7, 1.4);

    ctx.restore();
}

// 딸기 개수 및 포만감
let berryCount = Number(
    localStorage.getItem("berryCount") ?? 0
);

let fullness = Number(
    localStorage.getItem("fullness") ?? 30
);

// 딸기 개수 및 포만감 업데이트
function updateInventory() {

    document.getElementById("berryCount").textContent =
        berryCount;

    document.getElementById("hungerText").textContent =
        `${fullness}%`;

    document.getElementById("hungerFill").style.width =
        `${fullness}%`;

    // 현재 상태 저장
    localStorage.setItem("berryCount", berryCount);
    localStorage.setItem("fullness", fullness);
}

// 떨어지는 딸기 데이터
const fallingStrawberries = [];

for (let i = 0; i < 18; i++) {

    fallingStrawberries.push({

        x: Math.random() * 360,
        y: Math.random() * 320,

        speed: 12 + Math.random() * 18,
        scale: 0.6 + Math.random() * 0.7,

        rotation: Math.random() * Math.PI * 2,
        rotationSpeed: (Math.random() - 0.5) * 0.8,

        phase: Math.random() * Math.PI * 2
    });
}

// 딸기 애니메이션
function drawFallingStrawberries(elapsed) {

    const time = elapsed / 1000;

    fallingStrawberries.forEach(berry => {

        const y =
            (berry.y + time * berry.speed) % 420 - 20;

        const x =
            berry.x + Math.sin(time * 1.5 + berry.phase) * 12;

        // 딸기의 현재 위치 저장
        berry.currentX = x;
        berry.currentY = y;

        // 수집된 딸기는 잠시 숨기기
        if (Date.now() < (berry.hiddenUntil || 0)) {
            return;
        }

        ctx.save();

        ctx.translate(x, y);

        ctx.rotate(
            berry.rotation + time * berry.rotationSpeed
        );

        ctx.globalAlpha = 0.85;

        drawStrawberry(
            -5 * berry.scale,
            -5.5 * berry.scale,
            berry.scale
        );

        ctx.restore();
    });
}

// 픽셀 번개 그리기
function drawLightning(elapsed) {

    // 8초마다 번개 등장
    const cycle = elapsed % 8000;

    // 0.7초 동안만 표시
    if (cycle > 700) return;

    ctx.save();

    ctx.translate(285, 65);

    ctx.globalAlpha = 1 - cycle / 700;

    // 번개 빛 효과
    ctx.shadowColor = "#FFE97D";
    ctx.shadowBlur = 18;

    ctx.fillStyle = "#FFE36B";

    // 계단 모양 번개
    ctx.beginPath();

    ctx.moveTo(15, 0);
    ctx.lineTo(40, 0);
    ctx.lineTo(25, 25);
    ctx.lineTo(40, 25);
    ctx.lineTo(0, 75);
    ctx.lineTo(12, 38);
    ctx.lineTo(-2, 38);

    ctx.closePath();
    ctx.fill();

    ctx.restore();
}

// ========================================
// 캐릭터 대사
// ========================================

// 천둥호랑이 대사
const tigerMessages = [
    "꼬르륵쾅쾅!",
    "스초생 먹고 싶다",
    "젤타 ㄱㄱ",
    "커내 ㄱ?",
    "삐질게~",
    "딸기 많이많이",
    "퇴사 완료. 자유다!",
    "내 커피는?",
    "배고파아아"
];

// 벼락고양이 대사
const catMessages = [
    "꼬륵콩콩!",
    "배고파",
    "젤타 ㄱㄱ",
    "커내 ㄱㄱ",
    "스초생까지 조금만 더!",
    "삐질게~",
    "딸기 내놔!",
    "형도니 낮잠"
];

// 현재 말풍선 상태
let speechBubble = null;

// 이전 대사 저장
let lastMessage = {
    tiger: "",
    cat: ""
};

// ========================================
// 픽셀 말풍선 그리기
// ========================================

function drawSpeechBubble(message, x, y) {

    ctx.save();

    ctx.font = "12px DungGeunMo, monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    // 글자 길이에 따라 말풍선 크기 조절
    const padding = 12;
    const width = Math.ceil(
        ctx.measureText(message).width
    ) + padding * 2;

    const height = 28;

    // 화면 밖으로 나가지 않도록 위치 조절
    const left = Math.max(
        6,
        Math.min(
            canvas.width - width - 6,
            x - width / 2
        )
    );

    const top = y - height;

    // 말풍선 검은색 외곽선
    ctx.fillStyle = "#252936";
    ctx.fillRect(left + 4, top - 2, width - 8, height + 4);
    ctx.fillRect(left - 2, top + 4, width + 4, height - 8);
    ctx.fillRect(left, top, width, height);

    // 말풍선 내부
    ctx.fillStyle = "#FFF9ED";
    ctx.fillRect(left + 4, top, width - 8, height);
    ctx.fillRect(left, top + 4, width, height - 8);

    // 말풍선 꼬리 외곽선
    ctx.fillStyle = "#252936";
    ctx.fillRect(x - 6, y, 12, 4);
    ctx.fillRect(x - 4, y + 4, 8, 4);
    ctx.fillRect(x - 2, y + 8, 4, 4);

    // 말풍선 꼬리 내부
    ctx.fillStyle = "#FFF9ED";
    ctx.fillRect(x - 4, y - 2, 8, 5);
    ctx.fillRect(x - 2, y + 3, 4, 4);

    // 대사 출력
    ctx.fillStyle = "#49382F";

    ctx.fillText(
        message,
        left + width / 2,
        top + height / 2
    );

    ctx.restore();
}

// ========================================
// 캐릭터 터치 이벤트
// ========================================

canvas.addEventListener("pointerdown", (event) => {

    // 생일 당일에는 딸기 수집 및 캐릭터 터치 중단
    if (isBirthday()) return;

    const rect = canvas.getBoundingClientRect();

    const x =
        (event.clientX - rect.left)
        * canvas.width / rect.width;

    const y =
        (event.clientY - rect.top)
        * canvas.height / rect.height;


    
    // 현재 캐릭터 위치 가져오기
    const positions = getCharacterPositions();

    // 캐릭터 터치 범위 확인
    function isCharacterTouched(character) {

        return (
            x >= character.x &&
            x <= character.x + character.width &&
            y >= character.y - 5 &&
            y <= character.y + character.height
        );
    }

    // 벼락고양이 터치
    if (isCharacterTouched(positions.cat)) {

        showCharacterMessage("cat");

    // 천둥호랑이 터치
    } else if (isCharacterTouched(positions.tiger)) {

        showCharacterMessage("tiger");
    }
});

// 랜덤 대사 선택
function showCharacterMessage(character) {

    const messages =
        character === "tiger"
            ? tigerMessages
            : catMessages;

    // 직전 대사가 연속으로 나오지 않도록 설정
    const availableMessages = messages.filter(
        message => message !== lastMessage[character]
    );

    const message = availableMessages[
        Math.floor(
            Math.random() * availableMessages.length
        )
    ];

    lastMessage[character] = message;

    // 말풍선 정보 저장
    speechBubble = {
        character: character,
        message: message,

        // 3초 동안 표시
        endTime: Date.now() + 3000
    };
}

// 캐릭터 이동 테스트
// null이면 실제 진행률 사용
const TEST_PROGRESS = null;

// 생일까지의 모험 진행률
function getQuestProgress() {

    if (TEST_PROGRESS !== null) {
        return TEST_PROGRESS / 100;
    }

    const now = Date.now();

    return Math.min(
        1,
        Math.max(
            0,
            (now - questStart) /
            (birthday - questStart)
        )
    );
}

// 진행률에 따른 캐릭터 위치
function getCharacterPositions() {

    const progress = getQuestProgress();

    // 출발 위치에서 최대 105px 이동
    const moveX = Math.floor(progress * 105);

    return {

        cat: {
            x: 10 + moveX,
            y: 340,
            width: 60,
            height: 60
        },

        tiger: {
            x: 85 + moveX,
            y: 325,
            width: 80,
            height: 75
        }
    };
}

// 현재 캐릭터 행동
let currentAction = "walk";

// 행동 종료 시간
let actionEndTime = 0;

// 다음 랜덤 행동 시간
let nextActionTime = Date.now() + 8000;

// 자동 말풍선
let autoSpeech = null;

// 랜덤 행동 목록
const randomActions = [

    {
        type: "rest",
        character: "tiger",
        message: "삐질게~"
    },

    {
        type: "sleep",
        character: "both",
        message: "Zzz..."
    },

    {
        type: "rest",
        character: "tiger",
        message: "꼬르륵쾅쾅..."
    },

    {
        type: "rest",
        character: "cat",
        message: "또 배고파?"
    },

    {
        type: "jump",
        character: "tiger",
        message: "젤타 ㄱㄱ"
    },

    {
        type: "jump",
        character: "cat",
        message: "젤타 ㄱㄱ"
    },

    {
        type: "rest",
        character: "tiger",
        message: "커내 ㄱ?"
    },

    {
        type: "rest",
        character: "cat",
        message: "형도니낮잠"
    },

    {
        type: "rest",
        character: "tiger",
        message: "형도니낮잠"
    },

    {
        type: "jump",
        character: "cat",
        message: "커내 ㄱ"
    }
];

// 캐릭터 랜덤 행동 업데이트
function updateCharacterAction() {

    const now = Date.now();

    // 현재 행동이 끝나면 다시 걷기
    if (
        currentAction !== "walk" &&
        now >= actionEndTime
    ) {

        currentAction = "walk";
        autoSpeech = null;

        // 다음 행동까지 8~15초 대기
        nextActionTime =
            now + 8000 + Math.random() * 7000;
    }

    // 랜덤 행동 시작
    if (
        currentAction === "walk" &&
        now >= nextActionTime
    ) {

        // 사용자가 캐릭터를 터치한 경우 기다리기
        if (
            speechBubble &&
            now < speechBubble.endTime
        ) {
            return;
        }

        // 포만감에 따라 배고픔 대사 제외
        const availableActions = randomActions.filter(
            action => {

                if (fullness >= 100) {

                    return ![
                        "꼬르륵쾅쾅...",
                        "또 배고파?"
                    ].includes(action.message);
                }

                return true;
            }
        );

        const action = availableActions[
            Math.floor(
                Math.random() * availableActions.length
            )
        ];

        currentAction = action.type;

        actionEndTime = now + 3000;

        autoSpeech = {
            character: action.character,
            message: action.message
        };
    }
}

// 눈을 감은 캐릭터
function getSleepingSprite(sprite) {

    const sleeping = [...sprite];

    // 눈을 한 줄로 변경
    sleeping[5] = sleeping[5].replaceAll("K", "W");

    // 감은 눈 그리기
    const eyes = sleeping[5].split("");

    eyes[0] = "K";
    eyes[eyes.length - 1] = "K";

    eyes[4] = "K";
    eyes[5] = "K";

    eyes[9] = "K";
    eyes[10] = "K";

    sleeping[5] = eyes.join("");

    return sleeping;
}

// 잠자는 표시
function drawSleepEffect(x, y, elapsed) {

    ctx.save();

    ctx.fillStyle = "#FFFFFF";

    ctx.font = "bold 12px monospace";

    ctx.textAlign = "center";

    for (let i = 0; i < 3; i++) {

        const offset =
            (elapsed / 50 + i * 12) % 36;

        ctx.globalAlpha = 1 - offset / 36;

        ctx.fillText(
            "Z",
            x + i * 8,
            y - offset
        );
    }

    ctx.restore();
}

// 행동에 따른 캐릭터 모션
function getCharacterMotion(sprite, frame, elapsed) {

    switch (currentAction) {

        case "sleep":

            return {
                sprite: getSleepingSprite(sprite),
                bounce: 0
            };

        case "rest":

            return {
                sprite: sprite,
                bounce: 0
            };

        case "jump":

            return {
                sprite: sprite,
                bounce: -Math.abs(
                    Math.sin(elapsed / 130)
                ) * 10
            };

        default:

            return {
                sprite: getWalkingSprite(sprite, frame),
                bounce: frame === 0 ? 0 : -2
            };
    }
}

// 생일 이벤트 테스트
const TEST_BIRTHDAY = false;

// 촛불 상태
let candleLit = true;
let candleBlownAt = null;

// 생일 여부 확인
function isBirthday() {

    return TEST_BIRTHDAY || Date.now() >= birthday;
}

// 촛불 그리기
function drawCandle(x, y, elapsed) {

    ctx.save();
    ctx.translate(x, y);

    // 초 몸통
    ctx.fillStyle = "#FFF1DC";
    ctx.fillRect(-4, -30, 8, 30);

    // 분홍색 줄무늬
    ctx.fillStyle = "#FF8DAA";

    for (let i = 0; i < 4; i++) {
        ctx.fillRect(-4, -28 + i * 7, 8, 3);
    }

    // 심지
    ctx.fillStyle = "#49382F";
    ctx.fillRect(-1, -34, 2, 5);

    if (candleLit) {

        // 촛불 흔들림
        const flicker = Math.sin(elapsed / 100) * 2;

        // 촛불 주변 빛
        const glow = ctx.createRadialGradient(
            0, -43, 2,
            0, -43, 35
        );

        glow.addColorStop(
            0, "rgba(255,210,100,0.6)"
        );

        glow.addColorStop(
            1, "rgba(255,210,100,0)"
        );

        ctx.fillStyle = glow;
        ctx.fillRect(-35, -78, 70, 70);

        // 불꽃 바깥쪽
        ctx.fillStyle = "#FF9B3D";
        ctx.fillRect(-5, -46 + flicker, 10, 12);
        ctx.fillRect(-2, -52 + flicker, 4, 8);

        // 불꽃 안쪽
        ctx.fillStyle = "#FFF1A0";
        ctx.fillRect(-3, -43 + flicker, 6, 9);

    } else if (candleBlownAt !== null) {

        // 촛불을 끈 후 연기
        const smokeTime =
            (Date.now() - candleBlownAt) / 1000;

        if (smokeTime < 3) {

            for (let i = 0; i < 6; i++) {

                const rise = smokeTime * 15 + i * 6;

                ctx.globalAlpha =
                    Math.max(0, 1 - smokeTime / 3)
                    * (1 - i / 7) * 0.6;

                ctx.fillStyle = "#D6D6E0";

                ctx.fillRect(
                    Math.sin(rise / 8) * 5 - 2,
                    -35 - rise,
                    4 + i,
                    4 + i
                );
            }
        }
    }

    ctx.restore();
}

// 효과음 재생 환경
let audioContext = null;

function initAudio() {

    if (!audioContext) {
        audioContext = new (
            window.AudioContext ||
            window.webkitAudioContext
        )();
    }

    if (audioContext.state === "suspended") {
        audioContext.resume();
    }
}

// 촛불 끄는 바람 소리
function playBlowSound() {

    initAudio();

    const duration = 0.6;

    const buffer = audioContext.createBuffer(
        1,
        audioContext.sampleRate * duration,
        audioContext.sampleRate
    );

    const data = buffer.getChannelData(0);

    for (let i = 0; i < data.length; i++) {
        data[i] = Math.random() * 2 - 1;
    }

    const source = audioContext.createBufferSource();
    source.buffer = buffer;

    const filter = audioContext.createBiquadFilter();

    filter.type = "lowpass";
    filter.frequency.value = 900;

    const gain = audioContext.createGain();
    const now = audioContext.currentTime;

    gain.gain.setValueAtTime(0.01, now);
    gain.gain.linearRampToValueAtTime(0.15, now + 0.1);
    gain.gain.exponentialRampToValueAtTime(
        0.001, now + duration
    );

    source.connect(filter);
    filter.connect(gain);
    gain.connect(audioContext.destination);

    source.start();
    source.stop(now + duration);
}

// 퀘스트 완료 효과음
function playClearSound() {

    initAudio();

    const notes = [
        523.25,
        659.25,
        783.99,
        1046.50
    ];

    const now = audioContext.currentTime;

    notes.forEach((frequency, index) => {

        const oscillator =
            audioContext.createOscillator();

        const gain = audioContext.createGain();

        const start = now + index * 0.13;
        const duration = index === 3 ? 0.4 : 0.12;

        oscillator.type = "triangle";
        oscillator.frequency.value = frequency;

        gain.gain.setValueAtTime(0.08, start);

        gain.gain.exponentialRampToValueAtTime(
            0.001,
            start + duration
        );

        oscillator.connect(gain);
        gain.connect(audioContext.destination);

        oscillator.start(start);
        oscillator.stop(start + duration);
    });
}

// 생일 당일 특별 화면
function drawBirthdayScene(elapsed) {

    // 기존 실시간 하늘과 날씨 유지
    groundOffset = 0;

    drawBackground(elapsed);
    drawWeather(elapsed);

    // 중앙에 스초생 배치
    drawCake(132, 330.4, 1.2);

    // 케이크 위 촛불
    drawCandle(180, 328, elapsed);

    // 왼쪽 벼락고양이
    drawSprite(
        cat,
        45,
        340,
        4,
        { ...palette, W: "#F1EFFC" }
    );

    // 오른쪽 천둥호랑이
    drawSprite(
        tiger,
        235,
        325,
        5
    );

    // 천둥호랑이 생일 고깔모자
    drawPartyHat(253, 281, 4);

    // 이름표
    drawNameTag("벼락고양이", 75, 325);
    drawNameTag("천둥호랑이", 275, 270);

    // 벼락고양이 축하 말풍선
    if (candleLit) {

        drawSpeechBubble(
            "생일 축하해!",
            75,
            305
        );

    } else {

        drawSpeechBubble(
            "스초생 먹자!",
            75,
            305
        );
    }
}

// 크리스마스 산타 모자
function drawSantaHat(x, y, scale) {

    const hat = [
        ".....RRRR...",
        "...RRRRRRR..",
        "..RRRRRRRRW.",
        ".RRRRRRRRWWW",
        ".RRRRRRR..W.",
        "WWWWWWWWW...",
        "WWWWWWWWW..."
    ];

    const colors = {
        R: "#E84B55",
        W: "#FFF7E9"
    };

    hat.forEach((row, rowIndex) => {

        [...row].forEach((pixel, colIndex) => {

            if (pixel === ".") return;

            ctx.fillStyle = colors[pixel];

            ctx.fillRect(
                x + colIndex * scale,
                y + rowIndex * scale,
                scale,
                scale
            );
        });
    });
}

// 생일 고깔모자
function drawPartyHat(x, y, scale) {

    const hat = [
        "....YYY....",
        "....YYY....",
        ".....P.....",
        "....PPP....",
        "....PWP....",
        "...PPWPP...",
        "...PPPPP...",
        "..PWPPPWP..",
        "..PPPPPPP..",
        ".PPPPWPPPP.",
        "WWWWWWWWWWW"
    ];

    const colors = {
        P: "#FF8DAA",
        Y: "#FFD568",
        W: "#FFF7E9"
    };

    hat.forEach((row, rowIndex) => {

        [...row].forEach((pixel, colIndex) => {

            if (pixel === ".") return;

            ctx.fillStyle = colors[pixel];

            ctx.fillRect(
                x + colIndex * scale,
                y + rowIndex * scale,
                scale,
                scale
            );
        });
    });
}

// 전체 게임 화면 그리기
function drawScene(timestamp) {

    if (animationStart === null) {
        animationStart = timestamp;
    }

    const elapsed = timestamp - animationStart;

    // 생일 당일 특별 화면으로 전환
    if (isBirthday()) {

        drawBirthdayScene(elapsed);

        requestAnimationFrame(drawScene);

        return;
    }

    // 바닥 이동
    groundOffset = Math.floor(elapsed / 35) % 16;

    // 랜덤 행동 업데이트
    updateCharacterAction();

    const frame = Math.floor(elapsed / 250) % 2;

    // 캐릭터별 현재 모션
    const tigerMotion = getCharacterMotion(
        tiger,
        frame,
        elapsed
    );

    const catMotion = getCharacterMotion(
        cat,
        1 - frame,
        elapsed
    );

    const tigerBounce = tigerMotion.bounce;
    const catBounce = catMotion.bounce;

    // 배경
    drawBackground(elapsed);

    // 실제 날씨 효과
    drawWeather(elapsed);

    // 떨어지는 딸기
    drawFallingStrawberries(elapsed);

    // 스초생 케이크
    drawCake(290, 356.5, 0.75);

    // 스초생 이름표
    drawNameTag("스초생", 320, 333);

    // 현재 캐릭터 위치 계산
    const positions = getCharacterPositions();

    // 벼락고양이
    drawSprite(
        catMotion.sprite,
        positions.cat.x,
        positions.cat.y + catBounce,
        4,
        { ...palette, W: "#F1EFFC" }
    );

    // 천둥호랑이
    drawSprite(
        tigerMotion.sprite,
        positions.tiger.x,
        positions.tiger.y + tigerBounce,
        5
    );

    // 12월 25일 크리스마스 특별 의상
    if (getLandscape() === "christmas") {

        // 벼락고양이 산타 모자
        drawSantaHat(
            positions.cat.x + 12,
            positions.cat.y + catBounce - 24,
            4
        );

        // 천둥호랑이 산타 모자
        drawSantaHat(
            positions.tiger.x + 15,
            positions.tiger.y + tigerBounce - 30,
            5
        );
    }

    // 벼락고양이 이름표
    drawNameTag(
        "벼락고양이",
        positions.cat.x + 30,
        325 + catBounce
    );

    // 천둥호랑이 이름표
    drawNameTag(
        "천둥호랑이",
        positions.tiger.x + 40,
        310 + tigerBounce
    );

    // 사용자 터치 말풍선 우선 표시
    if (
        speechBubble &&
        Date.now() < speechBubble.endTime
    ) {

        if (speechBubble.character === "tiger") {

            drawSpeechBubble(
                speechBubble.message,
                positions.tiger.x + 40,
                290 + tigerBounce
            );

        } else {

            drawSpeechBubble(
                speechBubble.message,
                positions.cat.x + 30,
                305 + catBounce
            );
        }

    } else {

        speechBubble = null;

        // 잠자는 행동
        if (currentAction === "sleep") {

            drawSleepEffect(
                positions.cat.x + 30,
                305,
                elapsed
            );

            drawSleepEffect(
                positions.tiger.x + 40,
                290,
                elapsed
            );

        // 랜덤 행동 말풍선
        } else if (autoSpeech) {

            if (autoSpeech.character === "tiger") {

                drawSpeechBubble(
                    autoSpeech.message,
                    positions.tiger.x + 40,
                    290 + tigerBounce
                );

            } else {

                drawSpeechBubble(
                    autoSpeech.message,
                    positions.cat.x + 30,
                    305 + catBounce
                );
            }
        }
    }

    // 다음 프레임 실행
    requestAnimationFrame(drawScene);
}

// 애니메이션 시작
requestAnimationFrame(drawScene);


// ========================================
// 생일 카운트다운
// ========================================

// 날짜별 스테이지 및 미션
const dailyEvents = {
    "12-24": {
        stage: "STAGE 01",
        message: "스초생을 찾아 모험 중..."
    },
    "12-25": {
        stage: "STAGE 02",
        message: "크리스마스? 스초생이 더 중요함"
    },
    "12-26": {
        stage: "STAGE 03",
        message: "꼬르륵쾅쾅! 딸기를 확보하라"
    },
    "12-27": {
        stage: "STAGE 04",
        message: "젤타 하면서 잠시 휴식 중..."
    },
    "12-28": {
        stage: "STAGE 05",
        message: "스초생이 코앞이다!"
    },
    "12-29": {
        stage: "FINAL STAGE",
        message: "천둥호랑이 생일 축하해!"
    }
};

// 한국 시간 기준 현재 날짜
function getToday() {

    return new Intl.DateTimeFormat("sv-SE", {
        timeZone: "Asia/Seoul",
        year: "numeric",
        month: "2-digit",
        day: "2-digit"
    }).format(new Date());
}

// 날짜별 스테이지 적용
function updateDailyEvent() {

    const today = getToday().slice(5);

    const event = dailyEvents[today];

    if (!event) return;

    document.getElementById("stage").textContent =
        event.stage;

    document.getElementById("questMessage").textContent =
        event.message;
}

// 생일 날짜 (한국 시간)
const birthday = new Date(
    "2026-12-29T00:00:00+09:00"
).getTime();

// 모험 시작 날짜
const questStart = new Date(
    "2026-12-24T00:00:00+09:00"
).getTime();

// 진행률 바 생성
const progressBar = document.getElementById("progressBar");
const totalCells = 32;

for (let i = 0; i < totalCells; i++) {

    const cell = document.createElement("div");

    cell.className = "progress-cell";

    progressBar.appendChild(cell);
}

// 숫자를 두 자리로 표시
function padNumber(number) {
    return String(number).padStart(2, "0");
}

// 카운트다운 업데이트
function updateCountdown() {

    updateDailyEvent();

    const now = Date.now();

    // 생일까지 남은 시간
    const remaining = Math.max(0, birthday - now);

    // 생일 당일 화면 전환
    if (isBirthday()) {

        document.getElementById("dday").textContent =
            "D-DAY";

        document.getElementById("stage").textContent =
            "QUEST CLEAR";

        document.getElementById("questMessage").textContent =
            "천둥호랑이 생일 축하해!";

        // 기존 모험 관련 화면 숨기기
        document.querySelector(".inventory-section")
            .style.display = "none";

        document.querySelector(".coffee-section")
            .style.display = "none";

        document.querySelector(".countdown-section")
            .style.display = "none";

        // 촛불 이벤트 표시
        document.getElementById("birthdayEvent")
            .hidden = false;

        return;
    }

    const totalSeconds = Math.floor(remaining / 1000);

    const days = Math.floor(totalSeconds / 86400);
    const hours = Math.floor(totalSeconds / 3600) % 24;
    const minutes = Math.floor(totalSeconds / 60) % 60;
    const seconds = totalSeconds % 60;

    // 디데이 계산
    const dday = Math.ceil(remaining / 86400000);

    document.getElementById("dday").textContent =
        dday > 0 ? `D-${dday}` : "D-DAY";

    // 남은 시간 표시
    document.getElementById("days").textContent =
        padNumber(days);

    document.getElementById("hours").textContent =
        padNumber(hours);

    document.getElementById("minutes").textContent =
        padNumber(minutes);

    document.getElementById("seconds").textContent =
        padNumber(seconds);

    // 남은 거리를 일 단위로 표시
    document.getElementById("distance").textContent =
        `스초생까지 남은 거리 ${(remaining / 86400000).toFixed(2)}일`;

    // 모험 진행률 계산
    const progress = Math.min(
        100,
        Math.max(
            0,
            (now - questStart) / (birthday - questStart) * 100
        )
    );

    document.getElementById("progressText").textContent =
        `${progress.toFixed(4)}% 스초생에 가까워짐`;

    // 진행률에 따라 픽셀 채우기
    const activeCells = Math.floor(
        progress / 100 * totalCells
    );

    document.querySelectorAll(".progress-cell")
        .forEach((cell, index) => {

            cell.classList.toggle(
                "active",
                index < activeCells
            );
        });

    // 생일 당일 메시지
    if (remaining <= 0) {

        document.getElementById("questMessage").textContent =
            "천둥호랑이 생일 축하해!";
    }
}

// 최초 실행
updateCountdown();

// 1초마다 갱신
setInterval(updateCountdown, 1000);


// 최초 보관함 화면 업데이트
updateInventory();


// 날짜가 바뀌면 딸기 및 포만감 초기화
function checkDailyReset() {

    const today = getToday();

    const savedDate = localStorage.getItem("lastFeedDate");

    if (savedDate !== today) {

        berryCount = 0;
        fullness = 30;

        localStorage.setItem("lastFeedDate", today);

        document.getElementById("feedMessage").textContent =
            "꼬르륵쾅쾅! 오늘도 배고프다!";

        updateInventory();
    }
}

// 최초 접속 시 확인
checkDailyReset();

// 날짜 변경 여부 확인
setInterval(checkDailyReset, 1000);


// 최초 접속 시 날씨 조회
updateWeatherUI();

fetchWeather();

// 10분마다 실제 날씨 갱신
setInterval(fetchWeather, 10 * 60 * 1000);


// 커피 내기 전적
let catCoffeeCount = Number(
    localStorage.getItem("catCoffeeCount") ?? 0
);

let tigerCoffeeCount = Number(
    localStorage.getItem("tigerCoffeeCount") ?? 0
);

// 뽑기 진행 여부
let coffeePlaying = false;

// 커피 내기 전적 업데이트
function updateCoffeeRecord() {

    document.getElementById("catCoffeeCount")
        .textContent = catCoffeeCount;

    document.getElementById("tigerCoffeeCount")
        .textContent = tigerCoffeeCount;

    // 브라우저에 전적 저장
    localStorage.setItem(
        "catCoffeeCount",
        catCoffeeCount
    );

    localStorage.setItem(
        "tigerCoffeeCount",
        tigerCoffeeCount
    );
}

// 커피 내기 시작
function playCoffeeGame() {

    if (coffeePlaying || Date.now() >= birthday) return;

    coffeePlaying = true;

    const button =
        document.getElementById("coffeeButton");

    const result =
        document.getElementById("coffeeResult");

    button.disabled = true;
    button.textContent = "뽑는 중...";

    let turn = 0;

    // 이름이 번갈아 나타나는 효과
    const animation = setInterval(() => {

        result.textContent =
            turn % 2 === 0
                ? "🐱 벼락고양이"
                : "🐯 천둥호랑이";

        turn++;

    }, 100);

    // 2초 후 결과 결정
    setTimeout(() => {

        clearInterval(animation);

        // 각각 50% 확률
        const loser =
            Math.random() < 0.5 ? "cat" : "tiger";

        if (loser === "cat") {

            catCoffeeCount++;

            result.textContent =
                "🐱 벼락고양이 당첨!";

            speechBubble = {
                character: "cat",
                message: "힝구ㅜㅜ",
                endTime: Date.now() + 3000
            };

        } else {

            tigerCoffeeCount++;

            result.textContent =
                "🐯 천둥호랑이 당첨!";

            speechBubble = {
                character: "tiger",
                message: "아 다시 해.",
                endTime: Date.now() + 3000
            };
        }

        updateCoffeeRecord();

        coffeePlaying = false;

        button.disabled = false;
        button.textContent = "한 판 더?";

    }, 2000);
}

// 커피 내기 버튼 연결
document.getElementById("coffeeButton")
    .addEventListener("click", playCoffeeGame);

// 저장된 전적 불러오기
updateCoffeeRecord();

// 생일 축하 메시지 표시
function showBirthdayGreeting() {

    // 퀘스트 완료 효과음
    playClearSound();

    const greeting =
        document.getElementById("birthdayGreeting");

    greeting.hidden = false;

    // 기존 폭죽 제거
    greeting.querySelectorAll(".greeting-confetti")
        .forEach(particle => particle.remove());

    const colors = [
        "#FFD568",
        "#FF8DAA",
        "#76FFD0",
        "#A9A0FF",
        "#FFFFFF"
    ];

    // 축하 폭죽 생성
    for (let i = 0; i < 100; i++) {

        const particle =
            document.createElement("span");

        particle.className = "greeting-confetti";

        particle.style.left =
            Math.random() * 100 + "%";

        particle.style.backgroundColor =
            colors[
                Math.floor(Math.random() * colors.length)
            ];

        particle.style.animationDuration =
            3 + Math.random() * 4 + "s";

        particle.style.animationDelay =
            Math.random() * 2 + "s";

        particle.style.opacity =
            0.5 + Math.random() * 0.5;

        greeting.appendChild(particle);

        // 애니메이션이 끝나면 제거
        particle.addEventListener(
            "animationend",
            () => particle.remove()
        );
    }
}

// 확인 버튼
document.getElementById("closeGreeting")
    .addEventListener("click", () => {

        document.getElementById("birthdayGreeting")
            .hidden = true;

    });


// 촛불 끄기 이벤트
document.getElementById("blowButton")
    .addEventListener("click", function () {

        if (!isBirthday()) return;

        // 초가 꺼져 있으면 다시 켜기
        if (!candleLit) {

            candleLit = true;
            candleBlownAt = null;

            this.textContent = "🎂 초 불기";

            document.getElementById("candleMessage")
                .textContent = "소원을 빌어주세요!";

            return;
        }

        // 초 끄기
        candleLit = false;
        candleBlownAt = Date.now();

        // 연출 중에는 중복 클릭 방지
        this.disabled = true;
        this.textContent = "소원 빌기 완료!";

        document.getElementById("candleMessage")
            .textContent = "생일 축하해!";

        // 촛불 끄기 효과음
        playBlowSound();

        // 2초 뒤 축하 화면 표시
        setTimeout(() => {

            showBirthdayGreeting();

            // 다시 초를 켤 수 있도록 변경
            this.disabled = false;
            this.textContent = "🕯️ 초 다시 켜기";

        }, 2000);
    });