
// 날씨 코드와 아이콘 매핑
const weatherCodeMap = {
    'SKY': {
        '1': { icon: 'fas fa-sun', text: '맑음' },
        '3': { icon: 'fas fa-cloud-sun', text: '구름많음' },
        '4': { icon: 'fas fa-cloud', text: '흐림' }
    },
    'PTY': {
        '0': null,
        '1': { icon: 'fas fa-cloud-rain', text: '비' },
        '2': { icon: 'fas fa-cloud-rain', text: '비/눈' },
        '3': { icon: 'fas fa-snowflake', text: '눈' },
        '4': { icon: 'fas fa-cloud-showers-heavy', text: '소나기' }
    }
};

// DOM 요소들
const citySelector = document.querySelector('.city-selector');
const weatherContainer = document.getElementById('weatherContainer');
const loading = document.getElementById('loading');
const error = document.getElementById('error');
const backBtn = document.getElementById('backBtn');
const retryBtn = document.getElementById('retryBtn');

// 현재 선택된 도시 정보
let currentCity = null;

// 현재 시간 업데이트
function updateCurrentTime() {
    const now = new Date();
    const options = {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        weekday: 'long'
    };
    document.getElementById('currentTime').textContent = now.toLocaleDateString('ko-KR', options);
}

// 날씨 상태 결정
function getWeatherStatus(skyCode, ptyCode) {
    // 강수 상태가 있으면 우선
    if (ptyCode && ptyCode !== '0' && weatherCodeMap.PTY[ptyCode]) {
        return weatherCodeMap.PTY[ptyCode];
    }
    
    // 하늘 상태
    if (skyCode && weatherCodeMap.SKY[skyCode]) {
        return weatherCodeMap.SKY[skyCode];
    }
    
    return { icon: 'fas fa-question', text: '정보없음' };
}

// 날씨 데이터 가져오기
async function fetchWeatherData(nx, ny) {
    try {
        const response = await fetch(`/api/weather?nx=${nx}&ny=${ny}`);
        
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        const data = await response.json();
        
        if (data.error) {
            throw new Error(data.error);
        }
        
        return data;
    } catch (error) {
        console.error('날씨 데이터 조회 실패:', error);
        throw error;
    }
}

// 날씨 데이터 파싱
function parseWeatherData(data) {
    try {
        const items = data.response.body.items.item;
        const now = new Date();
        const currentDate = now.getFullYear().toString() + 
                          (now.getMonth() + 1).toString().padStart(2, '0') + 
                          now.getDate().toString().padStart(2, '0');
        const currentHour = now.getHours().toString().padStart(2, '0') + '00';
        
        // 현재 시간에 가장 가까운 예보 데이터 찾기
        const currentData = {};
        
        // 각 카테고리별로 현재 시간에 가장 가까운 데이터 찾기
        ['TMP', 'REH', 'SKY', 'PTY', 'WSD', 'POP'].forEach(category => {
            const categoryItems = items.filter(item => item.category === category);
            
            // 현재 시간 이후의 첫 번째 예보 찾기
            let targetItem = categoryItems.find(item => 
                item.fcstDate === currentDate && item.fcstTime >= currentHour
            );
            
            // 현재 시간 이후 데이터가 없으면 가장 최근 데이터 사용
            if (!targetItem && categoryItems.length > 0) {
                targetItem = categoryItems[0];
            }
            
            if (targetItem) {
                currentData[category] = targetItem.fcstValue;
            }
        });
        
        return {
            temperature: currentData.TMP || '-',
            humidity: currentData.REH || '-',
            skyCode: currentData.SKY || '1',
            ptyCode: currentData.PTY || '0',
            windSpeed: currentData.WSD || '-',
            rainProbability: currentData.POP || '-'
        };
    } catch (error) {
        console.error('날씨 데이터 파싱 오류:', error);
        throw new Error('날씨 데이터를 처리할 수 없습니다.');
    }
}

// 날씨 정보 표시
function displayWeather(cityName, weatherData) {
    const weatherStatus = getWeatherStatus(weatherData.skyCode, weatherData.ptyCode);
    
    document.getElementById('cityName').textContent = cityName;
    document.getElementById('temperature').textContent = `${weatherData.temperature}°C`;
    document.getElementById('humidity').textContent = `${weatherData.humidity}%`;
    document.getElementById('windSpeed').textContent = `${weatherData.windSpeed}m/s`;
    document.getElementById('rainProbability').textContent = `${weatherData.rainProbability}%`;
    document.getElementById('feelsLike').textContent = `${weatherData.temperature}°C`;
    
    // 날씨 상태와 아이콘
    document.getElementById('weatherStatus').textContent = weatherStatus.text;
    document.getElementById('weatherIcon').innerHTML = `<i class="${weatherStatus.icon}"></i>`;
    
    updateCurrentTime();
    
    // 1분마다 시간 업데이트
    setInterval(updateCurrentTime, 60000);
}

// 화면 전환
function showScreen(screenName) {
    // 모든 화면 숨기기
    citySelector.style.display = 'none';
    weatherContainer.style.display = 'none';
    loading.style.display = 'none';
    error.style.display = 'none';
    
    // 선택된 화면 보이기
    switch(screenName) {
        case 'citySelector':
            citySelector.style.display = 'block';
            break;
        case 'weather':
            weatherContainer.style.display = 'block';
            break;
        case 'loading':
            loading.style.display = 'block';
            break;
        case 'error':
            error.style.display = 'block';
            break;
    }
}

// 에러 표시
function showError(message) {
    document.getElementById('errorMessage').textContent = message;
    showScreen('error');
}

// 날씨 조회 함수
async function getWeatherForCity(cityName, nx, ny) {
    showScreen('loading');
    
    try {
        const data = await fetchWeatherData(nx, ny);
        const weatherData = parseWeatherData(data);
        
        displayWeather(cityName, weatherData);
        showScreen('weather');
        
        currentCity = { name: cityName, nx, ny };
        
    } catch (error) {
        console.error('날씨 조회 실패:', error);
        showError(error.message || '날씨 정보를 불러올 수 없습니다.');
    }
}

// 이벤트 리스너 설정
document.addEventListener('DOMContentLoaded', function() {
    // 도시 버튼 클릭 이벤트
    document.querySelectorAll('.city-btn').forEach(btn => {
        btn.addEventListener('click', function() {
            const cityName = this.textContent;
            const nx = this.dataset.nx;
            const ny = this.dataset.ny;
            
            getWeatherForCity(cityName, nx, ny);
        });
    });
    
    // 뒤로가기 버튼
    backBtn.addEventListener('click', function() {
        showScreen('citySelector');
        currentCity = null;
    });
    
    // 재시도 버튼
    retryBtn.addEventListener('click', function() {
        if (currentCity) {
            getWeatherForCity(currentCity.name, currentCity.nx, currentCity.ny);
        } else {
            showScreen('citySelector');
        }
    });
    
    // 초기 화면 설정
    showScreen('citySelector');
    
    // 키보드 이벤트 (ESC로 뒤로가기)
    document.addEventListener('keydown', function(e) {
        if (e.key === 'Escape' && weatherContainer.style.display === 'block') {
            showScreen('citySelector');
            currentCity = null;
        }
    });
});

// 페이지 가시성 변경 시 시간 업데이트
document.addEventListener('visibilitychange', function() {
    if (!document.hidden && weatherContainer.style.display === 'block') {
        updateCurrentTime();
    }
});


