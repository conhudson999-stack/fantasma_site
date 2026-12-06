import './style.css'
import './shared.js'

// --- Hero wraith entrance animation ---
const heroWraith = document.querySelector('.wraith-figure')
if (heroWraith) {
  setTimeout(() => {
    heroWraith.classList.add('wraith-entered')
  }, 2400)
}

// --- Hero intro video play/pause ---
const heroIntroVideo = document.getElementById('heroIntroVideo')
const heroIntroPlayBtn = document.getElementById('heroIntroPlayBtn')
if (heroIntroVideo && heroIntroPlayBtn) {
  const pauseIcon = '<svg width="48" height="48" viewBox="0 0 24 24" fill="white"><rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/></svg>'
  const playIcon = '<svg width="48" height="48" viewBox="0 0 24 24" fill="white"><polygon points="5,3 19,12 5,21"/></svg>'

  function toggleVideo() {
    if (heroIntroVideo.paused) {
      heroIntroVideo.play()
      heroIntroPlayBtn.innerHTML = pauseIcon
      heroIntroPlayBtn.classList.add('is-playing')
      heroIntroPlayBtn.setAttribute('aria-label', 'Pause video')
    } else {
      heroIntroVideo.pause()
      heroIntroPlayBtn.innerHTML = playIcon
      heroIntroPlayBtn.classList.remove('is-playing')
      heroIntroPlayBtn.setAttribute('aria-label', 'Play video')
    }
  }

  heroIntroPlayBtn.addEventListener('click', toggleVideo)
  heroIntroVideo.addEventListener('click', toggleVideo)

  heroIntroVideo.addEventListener('ended', () => {
    heroIntroPlayBtn.innerHTML = playIcon
    heroIntroPlayBtn.classList.remove('is-playing')
    heroIntroPlayBtn.setAttribute('aria-label', 'Play video')
  })
}

// --- Contact gold line reveal ---
const goldLine = document.querySelector('.contact-gold-line')
if (goldLine) {
  const goldLineObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          goldLine.classList.add('is-visible')
          goldLineObserver.unobserve(goldLine)
        }
      })
    },
    { threshold: 0.1 }
  )
  goldLineObserver.observe(goldLine)
}

// ============================================
// COACHES SECTION
// ============================================
const coachesData = [
  {
    id: 'connor-hudson',
    name: 'Connor Hudson',
    title: 'Head Coach — Wilmington, NC (Founder)',
    photo: '/connor-profile.jpeg',
    bio: 'Former NCAA Division 1 and semi-professional player whose deep, unconditional love for the game drives everything he does. Connor founded Fantasma to provide elite training from coaches you can trust, while serving the ultimate goal of spreading the word of God.',
    teams: [
      {
        logo: '/FR_logo.png',
        name: 'Franklin Regional',
        location: 'Murrysville, PA',
        years: '2016 – 2019',
        glowColor: '#C5A55A',
        description: 'Came up through one of Western Pennsylvania\'s most competitive high school programs. Two-time WPIAL champion (2018, 2019) and PIAA state semi-finalist, earning two All-WPIAL and one All-State selection along the way. Captained the team as a senior and built the technical foundation that carried into the college game.'
      },
      {
        logo: '/presby_logo.png',
        name: 'Presbyterian College',
        location: 'Clinton, SC',
        years: '2020 – 2023',
        glowColor: '#2E7BD5',
        description: 'Competed as a four-year NCAA Division 1 athlete in Clinton, SC, logging over 50 appearances with the majority being starts. Named Big South Defender of the Week for standout performances on the back line. Tested himself against elite competition including national defending champions Clemson University and the University of South Carolina. Developed a deep understanding of high-level tactical systems, grew as a vocal leader, and gained invaluable experience competing against top collegiate talent week in and week out.'
      },
      {
        logo: '/cardinals_logo.png',
        name: 'Commonwealth Cardinals FC',
        location: 'Fredericksburg, VA',
        years: 'Summer 2022',
        glowColor: '#CC0000',
        description: 'Selected to the inaugural USL League 2 roster for Commonwealth Cardinals FC in Fredericksburg, VA. Helped lay the groundwork for the club\'s identity and culture in its very first competitive season, gaining early semi-professional experience alongside players from programs across the country.'
      },
      {
        logo: '/steelcity_logo.png',
        name: 'Steel City FC',
        location: 'Pittsburgh, PA',
        years: 'Summer 2023',
        glowColor: '#FFD700',
        description: 'Part of a record-breaking USL League 2 squad based in Pittsburgh, PA that captured the conference championship. Competed at the semi-professional level against high-caliber opposition, sharpening game intelligence, on-field communication, and the ability to perform under pressure in high-stakes match situations.'
      },
      {
        logo: '/grove_logo.png',
        name: 'Grove City College',
        location: 'Grove City, PA',
        years: '2024',
        glowColor: '#E00000',
        description: 'Returned to collegiate soccer for a graduate year at the NCAA Division 3 level in Grove City, PA. Became a consistent starter from day one, chipping in several goals and bringing Division 1 experience and leadership to the squad. Helped guide the team to a conference finalist finish in a tightly contested season.'
      }
    ]
  },
  {
    id: 'colton-hudson',
    name: 'Colton Hudson',
    title: 'Head Coach — Pittsburgh, PA',
    photo: '/colton-profile.jpeg',
    bio: 'Two-time NCAA DIII All-American, two-time Conference Defensive Player of the Year, and WPIAL champion whose relentless work ethic and love for competing have defined his career. Colton is a born leader who captained teams at every level and thrives in the biggest moments.',
    teams: [
      {
        logo: '/FR_logo.png',
        name: 'Franklin Regional',
        location: 'Murrysville, PA',
        years: '2017 – 2021',
        glowColor: '#C5A55A',
        description: 'A standout at one of Western Pennsylvania\u2019s premier high school programs. Multiple-time All-WPIAL selection who captained the team his junior and senior years. Won a WPIAL championship in 2019 and led multiple state tournament runs throughout his career, establishing himself as one of the top defenders in the region.'
      },
      {
        logo: '/grove_logo.png',
        name: 'Grove City College',
        location: 'Grove City, PA',
        years: '2022 – Present',
        glowColor: '#E00000',
        description: 'Heading into his senior year in fall 2026, Colton has been a cornerstone of the Grove City defense. He has made three Presidents Athletic Conference Tournament Final appearances. In fall 2025, he helped lead the team to its first conference final victory since 2005, punching the program\u2019s first ever ticket to the NCAA DIII National Tournament. That season, Colton earned Conference Defensive Player of the Year and was named a United Soccer Coaches NCAA DIII 3rd Team All-American.'
      }
    ]
  }
]

let activeCoachIndex = 0
let coachTeamActiveIndex = 0
let currentCoachTeams = []

function initCoaches() {
  if (coachesData.length === 0) return
  renderCoachAccordion()
  selectCoach(0)
  setupCoachCarouselControls()
}

function renderCoachAccordion() {
  const container = document.getElementById('coachesAccordion')
  if (!container) return

  container.innerHTML = coachesData.map((coach, i) => {
    const initials = coach.name.split(' ').map(w => w[0]).join('')
    const photoHTML = coach.photo
      ? `<img src="${coach.photo}" alt="${coach.name}" loading="lazy" />`
      : `<div class="coach-photo-placeholder">${initials}</div>`

    return `
      <div class="coach-item${i === 0 ? ' active' : ''}" data-coach-index="${i}">
        <button class="coach-header" aria-expanded="${i === 0 ? 'true' : 'false'}">
          <div class="coach-header-left">
            <span class="coach-header-name">${coach.name.toUpperCase()}</span>
            <span class="coach-header-title">${coach.title}</span>
          </div>
          <span class="coach-icon">&#9662;</span>
        </button>
        <div class="coach-body">
          <div class="coach-body-inner">
            <div class="coach-photo">${photoHTML}</div>
            <p class="coach-bio">${coach.bio}</p>
          </div>
        </div>
      </div>
    `
  }).join('')

  container.querySelectorAll('.coach-header').forEach(button => {
    button.addEventListener('click', () => {
      const item = button.parentElement
      const index = parseInt(item.dataset.coachIndex)
      const wasActive = item.classList.contains('active')

      container.querySelectorAll('.coach-item').forEach(ci => {
        ci.classList.remove('active')
        ci.querySelector('.coach-body').style.maxHeight = null
        ci.querySelector('.coach-header').setAttribute('aria-expanded', 'false')
      })

      if (!wasActive) {
        item.classList.add('active')
        const body = item.querySelector('.coach-body')
        body.style.maxHeight = body.scrollHeight + 'px'
        button.setAttribute('aria-expanded', 'true')

        if (index !== activeCoachIndex) {
          activeCoachIndex = index
          selectCoach(index)
        }
      }
    })
  })

  const firstBody = container.querySelector('.coach-item.active .coach-body')
  if (firstBody) {
    firstBody.style.maxHeight = firstBody.scrollHeight + 'px'
  }
}

function selectCoach(index) {
  activeCoachIndex = index
  coachTeamActiveIndex = 0
  currentCoachTeams = coachesData[index].teams
  renderCoachTeamCarousel()
}


function renderCoachTeamCarousel() {
  const track = document.getElementById('coachesCarouselTrack')
  const dots = document.getElementById('coachesCarouselDots')
  if (!track || !dots) return

  track.innerHTML = currentCoachTeams.map((team, i) => {
    const glowStyle = team.glowColor ? `--glow-color: ${team.glowColor}` : ''
    const logoHTML = team.logo
      ? `<img src="${team.logo}" alt="${team.name}" loading="lazy" />`
      : `<div class="coaches-logo-placeholder"><span>${team.name}</span></div>`

    return `<div class="coaches-carousel-card" data-team-index="${i}" style="${glowStyle}">${logoHTML}</div>`
  }).join('')

  dots.innerHTML = currentCoachTeams.map((_, i) =>
    `<button class="coaches-carousel-dot${i === 0 ? ' is-active' : ''}" data-team-dot="${i}" aria-label="Go to team ${i + 1}"></button>`
  ).join('')

  track.querySelectorAll('.coaches-carousel-card').forEach(card => {
    card.addEventListener('click', () => {
      const idx = parseInt(card.dataset.teamIndex)
      if (idx !== coachTeamActiveIndex) {
        coachTeamActiveIndex = idx
        updateCoachTeamCarousel()
      }
    })
  })

  dots.querySelectorAll('.coaches-carousel-dot').forEach(dot => {
    dot.addEventListener('click', () => {
      coachTeamActiveIndex = parseInt(dot.dataset.teamDot)
      updateCoachTeamCarousel()
    })
  })

  updateCoachTeamCarousel()
}

function updateCoachTeamCarousel() {
  const cards = document.querySelectorAll('.coaches-carousel-card')
  const dots = document.querySelectorAll('.coaches-carousel-dot')

  cards.forEach(card => {
    const index = parseInt(card.dataset.teamIndex)
    card.classList.toggle('is-active', index === coachTeamActiveIndex)
  })

  dots.forEach(dot => {
    dot.classList.toggle('is-active', parseInt(dot.dataset.teamDot) === coachTeamActiveIndex)
  })

  updateCoachTeamInfo()
}

function updateCoachTeamInfo() {
  const infoEl = document.getElementById('coachesTeamInfo')
  if (!infoEl) return

  const team = currentCoachTeams[coachTeamActiveIndex]
  if (!team) return

  infoEl.classList.add('is-fading')

  setTimeout(() => {
    infoEl.innerHTML = `
      <h4 class="coaches-team-info-name">${team.name.toUpperCase()}</h4>
      <p class="coaches-team-info-years">${team.years}${team.location ? ' \u2014 ' + team.location : ''}</p>
      <p class="coaches-team-info-desc">${team.description}</p>
    `
    infoEl.classList.remove('is-fading')
  }, 200)
}

function setupCoachCarouselControls() {
  const prevBtn = document.getElementById('coachesCarouselPrev')
  const nextBtn = document.getElementById('coachesCarouselNext')
  const carouselEl = document.getElementById('coachesCarousel')

  if (prevBtn) {
    prevBtn.addEventListener('click', () => {
      coachTeamActiveIndex = (coachTeamActiveIndex - 1 + currentCoachTeams.length) % currentCoachTeams.length
      updateCoachTeamCarousel()
    })
  }

  if (nextBtn) {
    nextBtn.addEventListener('click', () => {
      coachTeamActiveIndex = (coachTeamActiveIndex + 1) % currentCoachTeams.length
      updateCoachTeamCarousel()
    })
  }

  if (carouselEl) {
    let touchStartX = 0
    const SWIPE_THRESHOLD = 50

    carouselEl.addEventListener('touchstart', (e) => {
      touchStartX = e.changedTouches[0].screenX
    }, { passive: true })

    carouselEl.addEventListener('touchend', (e) => {
      const diff = touchStartX - e.changedTouches[0].screenX
      if (Math.abs(diff) > SWIPE_THRESHOLD) {
        if (diff > 0) {
          coachTeamActiveIndex = (coachTeamActiveIndex + 1) % currentCoachTeams.length
        } else {
          coachTeamActiveIndex = (coachTeamActiveIndex - 1 + currentCoachTeams.length) % currentCoachTeams.length
        }
        updateCoachTeamCarousel()
      }
    }, { passive: true })
  }

}

// --- Contact form ---
const contactForm = document.getElementById('contactForm')

if (contactForm) {
  contactForm.addEventListener('submit', async (e) => {
    e.preventDefault()

    const submitBtn = contactForm.querySelector('button[type="submit"]')
    const name = contactForm.querySelector('#name').value
    const email = contactForm.querySelector('#email').value
    const phone = contactForm.querySelector('#phone').value
    const message = contactForm.querySelector('#message').value

    submitBtn.disabled = true
    submitBtn.textContent = 'Sending...'

    try {
      const response = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, phone, message }),
      })
      const result = await response.json()

      if (result.success) {
        contactForm.innerHTML = `
          <div class="form-success">
            <h3>MESSAGE SENT!</h3>
            <p>Thanks ${name}! We'll get back to you within 24 hours. Check your email for a confirmation.</p>
          </div>
        `
      } else {
        submitBtn.disabled = false
        submitBtn.textContent = 'Send Message'
        alert(result.error || 'Something went wrong. Please try again or email us directly.')
      }
    } catch {
      submitBtn.disabled = false
      submitBtn.textContent = 'Send Message'
      alert('Something went wrong. Please try again or email us directly.')
    }
  })
}

// Keyboard navigation for the coach team carousel
document.addEventListener('keydown', (e) => {
  if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return
  const coachesSection = document.getElementById('coaches')
  if (!coachesSection) return
  const rect = coachesSection.getBoundingClientRect()
  const coachesInView = rect.top < window.innerHeight && rect.bottom > 0
  if (coachesInView && currentCoachTeams.length > 0) {
    if (e.key === 'ArrowLeft') {
      coachTeamActiveIndex = (coachTeamActiveIndex - 1 + currentCoachTeams.length) % currentCoachTeams.length
    } else {
      coachTeamActiveIndex = (coachTeamActiveIndex + 1) % currentCoachTeams.length
    }
    updateCoachTeamCarousel()
  }
})

initCoaches()
