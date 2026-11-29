const mongoose = require('mongoose')

function slugifyTitle(title = '') {
  return String(title)
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'blog'
}

const BlogSEOSchema = new mongoose.Schema({
  metaTitle: { type: String, default: '' },
  metaDescription: { type: String, default: '' },
  focusKeyword: { type: String, default: '' },
  ogTitle: { type: String, default: '' },
  ogDescription: { type: String, default: '' },
  ogImage: { type: String, default: '' },
  indexing: { type: String, enum: ['index', 'noindex'] }
}, { _id: false })

const BlogSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true },
  slug: { type: String, unique: true, sparse: true },
  excerpt: { type: String, default: '' },
  thumb: { type: String, default: '' },
  articleImages: { type: [String], default: [] },
  date: { type: String, default: '' },
  author: { type: String, default: '' },
  content: { type: String, default: '' },
  seo: { type: BlogSEOSchema, default: undefined }
}, { timestamps: true })

BlogSchema.pre('validate', async function(next) {
  if (!this.title) return next()

  const base = slugifyTitle(this.title)
  let slug = base
  let counter = 1

  if (!this.slug || this.isModified('title')) {
    while (await mongoose.models.Blog.exists({ slug, _id: { $ne: this._id } })) {
      slug = `${base}-${counter}`
      counter += 1
    }
    this.slug = slug
  }

  next()
})

BlogSchema.pre('findOneAndUpdate', function(next) {
  const update = this.getUpdate()
  if (!update) return next()

  const expandSeo = target => {
    if (!target || typeof target !== 'object' || Array.isArray(target) || !target.seo ||
      typeof target.seo !== 'object' || Array.isArray(target.seo)) {
      return
    }

    Object.entries(target.seo).forEach(([key, value]) => {
      target[`seo.${key}`] = value
    })
    delete target.seo
  }

  expandSeo(update.$set)
  expandSeo(update)
  next()
})

module.exports = mongoose.model('Blog', BlogSchema)
