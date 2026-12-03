import React, { useEffect, useId, useRef, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import Gallery from '../components/Gallery'
import { sanitizeRichText, hasRichTextContent } from '../components/RichTextEditor'
import { getTourSlug, getCanonicalTourSlug } from '../utils/tourSlug'
import BackButton from '../components/BackButton'
import SEOHead from '../components/SEOHead'
import { getImageUrl } from '../utils/imageUrl'

const API = import.meta.env.VITE_API_URL || 'http://localhost:4000'

function TourAccordion({
  title,
  children,
  className = '',
  headingLevel = 'h3',
  defaultExpanded = false,
  leading = null,
  ariaLabel
}) {
  const [expanded, setExpanded] = useState(defaultExpanded)
  const panelId = useId()
  const panelRef = useRef(null)
  const Heading = headingLevel

  const classes = ['tour-accordion', className, expanded && 'tour-accordion--open']
    .filter(Boolean)
    .join(' ')

  useEffect(() => {
    if (panelRef.current) {
      panelRef.current.inert = !expanded
    }
  }, [expanded])

  return (
    <section className={classes}>
      <Heading className="tour-accordion__heading">
        <button
          className="tour-accordion__trigger"
          type="button"
          aria-expanded={expanded}
          aria-controls={panelId}
          aria-label={ariaLabel}
          onClick={() => setExpanded(open => !open)}
        >
          <span className="tour-accordion__label">
            {leading}
            <span className="tour-accordion__title">{title}</span>
          </span>
          <svg className="tour-accordion__chevron" viewBox="0 0 20 20" aria-hidden="true">
            <path d="m5 7.5 5 5 5-5" />
          </svg>
        </button>
      </Heading>
      <div
        ref={panelRef}
        className={`tour-accordion__panel${expanded ? ' tour-accordion__panel--open' : ''}`}
        id={panelId}
        aria-hidden={!expanded}
      >
        <div className="tour-accordion__body">
          <div className="tour-accordion__body-inner">{children}</div>
        </div>
      </div>
    </section>
  )
}

function getPlainTextExcerpt(value = '', maxLength = 160) {
  if (typeof value !== 'string' || !value.trim()) return ''

  const doc = new DOMParser().parseFromString(value, 'text/html')
  const text = (doc.body.textContent || '')
    .replace(/\u00a0/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()

  if (!text) return ''
  if (text.length <= maxLength) return text

  const shortened = text.slice(0, maxLength - 1)
  const lastSpace = shortened.lastIndexOf(' ')
  return `${shortened.slice(0, lastSpace > maxLength * 0.7 ? lastSpace : maxLength - 1).trim()}…`
}

export default function Tour(){
  const { slug } = useParams()
  const nav = useNavigate()
  const [tour, setTour] = useState(null)

  useEffect(()=>{
    window.scrollTo(0, 0)
    // Fetch all tours (including published) to find the specific one
    fetch(`${API}/api/tours?status=published`)
      .then(r => {
        if (r.ok) return r.json()
        throw new Error('Failed to fetch tours')
      })
      .then(data => {
        // Keep ID fallback for existing bookmarks while public links use title slugs.
        const found = data.map(d=>({ ...d, id: d.id || d._id })).find(t => 
          (getTourSlug(t.title) === slug || t.id === slug || t._id === slug || t.slug === slug) && t.status === 'published'
        )
        if (found) {
          setTour(found)
        } else {
          setTour(null)
        }
      })
      .catch(() => {
        console.error('Failed to load tour')
        setTour(null)
      })
  }, [slug])


  const scrollToContact = () => {
    if (window.location.pathname !== '/'){
      nav('/')
      setTimeout(()=>{
        const el = document.getElementById('contact')
        if(el) el.scrollIntoView({behavior:'smooth'})
      }, 200)
    } else {
      const el = document.getElementById('contact')
      if(el) el.scrollIntoView({behavior:'smooth'})
    }
  }

  if(tour === null) return <div style={{padding:40, color:'#fff'}}>Please Wait</div>

  const descriptionHtml = sanitizeRichText(tour.desc || '')
  const descriptionExcerpt = getPlainTextExcerpt(descriptionHtml)
  const canonicalTourSlug = getCanonicalTourSlug(tour)
  const canonicalUrl = canonicalTourSlug
    ? `https://www.batuwatrip.com/tour/${canonicalTourSlug}`
    : undefined

  const normalizeFurtherInfoSections = (value) => {
    if (Array.isArray(value)) {
      return value
        .filter(Boolean)
        .map((section, index) => ({
          id: section?.id || `legacy-section-${index}`,
          title: typeof section?.title === 'string' ? section.title.trim() : '',
          content: typeof section?.content === 'string' ? section.content : '',
          displayPosition: section?.displayPosition === 'below-description' ? 'below-description' : 'below-images'
        }))
        .filter(section => section.title || section.content)
        .map((section, index) => ({
          ...section,
          title: section.title || `Section ${index + 1}`
        }))
    }

    if (typeof value === 'string' && value.trim()) {
      return [{ id: 'legacy-further-info', title: 'Further Information', content: value }]
    }

    return []
  }

  const furtherInfoSections = normalizeFurtherInfoSections(tour.details?.furtherInfo)
  const belowDescriptionSections = furtherInfoSections.filter(section => section.displayPosition === 'below-description')
  const belowImagesSections = furtherInfoSections.filter(section => section.displayPosition !== 'below-description')

  const renderFurtherInfoSection = (section, index) => (
    <TourAccordion
      key={`${slug}-${section.id || index}`}
      title={section.title || `Section ${index + 1}`}
      headingLevel="h4"
    >
      {hasRichTextContent(section.content) && (
        <div className="tour-rich-text" dangerouslySetInnerHTML={{ __html: sanitizeRichText(section.content) }} />
      )}
    </TourAccordion>
  )

  return (
    <>
      <SEOHead
        page={`tour-${slug}`}
        title={`${tour.title} | Batuwa Trip`}
        description={descriptionExcerpt}
        image={tour.img}
        seo={tour.seo}
        canonical={canonicalUrl}
      />
      <div className="tour-page" key={slug}>
      <div className="subpage-container__back"><BackButton onClick={() => nav('/')} /></div>

      <div className="tour-hero" style={{backgroundImage:`url("${getImageUrl(tour.img, 1200)}")`}}>
        <div className="hero-overlay">
          <h1>{tour.title}</h1>
          <p>
            {tour.location} • {tour.days} days
            {tour.difficulty && (
              <span style={{ textTransform: 'capitalize' }}> • {tour.difficulty}</span>
            )}
          </p>
        </div>
      </div>

      <div className="tour-content">
        <div className="left">
          <h2>About this tour</h2>
          <div className="tour-rich-text" dangerouslySetInnerHTML={{ __html: descriptionHtml }} />

          {belowDescriptionSections.length > 0 && (
            <div className="tour-further-info tour-further-info--below-description">
              {belowDescriptionSections.map(renderFurtherInfoSection)}
            </div>
          )}
          
          {/* Day-wise Itinerary */}
          {tour.itinerary && tour.itinerary.length > 0 && (
            <TourAccordion
              title="Tour Itinerary"
              className="tour-accordion--itinerary"
              defaultExpanded
            >
              <div className="itinerary-timeline">
                {tour.itinerary
                  .slice()
                  .sort((a, b) => (a.dayNumber || a.day || 0) - (b.dayNumber || b.day || 0))
                  .map((day, index) => {
                    const dayNumber = day.dayNumber || day.day || index + 1
                    const dayTitle = day.title || `Day ${dayNumber}`

                    return (
                      <TourAccordion
                        key={`${slug}-day-${dayNumber}-${index}`}
                        title={dayTitle}
                        headingLevel="h4"
                        className="tour-accordion--day"
                        ariaLabel={`Day ${dayNumber}: ${dayTitle}`}
                        leading={
                          <span className="itinerary-day-number" aria-hidden="true">
                            {dayNumber}
                          </span>
                        }
                      >
                        <div className="itinerary-day-content">
                          <p className="itinerary-day-description">{day.description}</p>
                        </div>
                      </TourAccordion>
                    )
                  })}
              </div>
            </TourAccordion>
          )}

          <TourAccordion
            key={`${slug}-gallery`}
            title="Gallery"
            className="tour-accordion--gallery"
            defaultExpanded
          >
            {tour.photos && tour.photos.length > 0 ? (
              <Gallery photos={tour.photos} />
            ) : (
              <p style={{ color: '#999', fontStyle: 'italic' }}>No gallery images available</p>
            )}
          </TourAccordion>

          {belowImagesSections.length > 0 && (
            <div className="tour-further-info">
              <h3>Further Information</h3>
              {belowImagesSections.map(renderFurtherInfoSection)}
            </div>
          )}
        </div>

        <aside className="right">
          <div className="box">
            <h3>Price</h3>
            {tour.showPrice !== false ? (
              <div className="price big">RS{tour.price}</div>
            ) : (
              <div style={{fontSize:16,fontWeight:700,color:'#2ecc71'}}>
                Price hidden
              </div>
            )}

            <p className="muted" style={{marginTop:12}}>{tour.details?.expenses}</p>
            <button
  className="btn"
  onClick={() => window.open("https://wa.me/9779801113350", "_blank")}
  style={{ width:'100%', minHeight:'44px', padding:'12px 20px', marginBottom: '8px' }}
>
  Inquiry Now
</button>

<button
  className="btn"
  onClick={() => window.open("https://forms.gle/vyEDLUAQUj8dSUvt8", "_blank")}
  style={{ width:'100%', minHeight:'44px', padding:'12px 20px' }}
>
  Book Now
</button>


          </div>
        </aside>
      </div>
      </div>
    </>
  )
}
