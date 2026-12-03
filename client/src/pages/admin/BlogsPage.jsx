import React, { useEffect, useState } from 'react'
import { getImageUrl } from '../../utils/imageUrl'
import AdminLayout from '../../components/admin/AdminLayout'
import Toast from '../../components/admin/Toast'
import Modal from '../../components/admin/Modal'
import ConfirmModal from '../../components/admin/ConfirmModal'
import RichTextEditor from '../../components/RichTextEditor'
import { useToast } from '../../hooks/useToast'
import { apiRequest, API, authHeaders } from '../../utils/api'

const EMPTY_BLOG_SEO = {
  metaTitle: '',
  metaDescription: '',
  focusKeyword: '',
  ogTitle: '',
  ogDescription: '',
  ogImage: '',
  indexing: 'index'
}

export default function BlogsPage() {
  const { toasts, showToast, removeToast } = useToast()
  const [blogs, setBlogs] = useState([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [showDeleteModal, setShowDeleteModal] = useState(false)
  const [selectedBlog, setSelectedBlog] = useState(null)
  const [seoData, setSeoData] = useState({ ...EMPTY_BLOG_SEO })
  const [changedSeoFields, setChangedSeoFields] = useState({})
  const [formData, setFormData] = useState({
    title: '',
    excerpt: '',
    thumb: '',
    articleImages: [],
    date: '',
    author: '',
    content: ''
  })
  const [uploadingImage, setUploadingImage] = useState(false)

  useEffect(() => {
    fetchBlogs()
  }, [])

  const [displayOrder, setDisplayOrder] = useState({ tourOrder: [], blogOrder: [] })

  useEffect(() => {
    fetchDisplayOrder()
  }, [])

  async function fetchDisplayOrder() {
    try {
      const data = await apiRequest('/api/admin/display-settings')
      setDisplayOrder(data || { tourOrder: [], blogOrder: [] })
    } catch (error) {
      console.error('Failed to fetch display order:', error)
    }
  }

  async function fetchBlogs() {
    try {
      setLoading(true)
      const data = await apiRequest('/api/blogs')
      setBlogs(data)
    } catch (error) {
      showToast(error.message, 'error')
    } finally {
      setLoading(false)
    }
  }

  async function saveDisplayOrder() {
    try {
      await apiRequest('/api/admin/display-settings', {
        method: 'PUT',
        body: JSON.stringify(displayOrder)
      })
      showToast('Display order saved successfully', 'success')
      fetchDisplayOrder()
    } catch (error) {
      showToast(error.message || 'Failed to save display order', 'error')
    }
  }

  function moveBlogInOrder(blogId, direction) {
    const currentOrder = [...displayOrder.blogOrder]
    const currentIndex = currentOrder.findIndex(id => id === blogId || id.toString() === blogId.toString())
    
    if (currentIndex === -1) {
      // Blog not in order, add to end
      setDisplayOrder({ ...displayOrder, blogOrder: [...currentOrder, blogId] })
      return
    }
    
    const targetIndex = direction === 'up' ? currentIndex - 1 : currentIndex + 1
    
    if (targetIndex >= 0 && targetIndex < currentOrder.length) {
      const newOrder = [...currentOrder]
      [newOrder[currentIndex], newOrder[targetIndex]] = [newOrder[targetIndex], newOrder[currentIndex]]
      setDisplayOrder({ ...displayOrder, blogOrder: newOrder })
    }
  }

  function addBlogToOrder(blogId) {
    const currentOrder = [...displayOrder.blogOrder]
    if (!currentOrder.find(id => id === blogId || id.toString() === blogId.toString())) {
      setDisplayOrder({ ...displayOrder, blogOrder: [...currentOrder, blogId] })
    }
  }

  function removeBlogFromOrder(blogId) {
    setDisplayOrder({
      ...displayOrder,
      blogOrder: displayOrder.blogOrder.filter(id => id !== blogId && id.toString() !== blogId.toString())
    })
  }

  function updateSeoField(field, value) {
    setSeoData(current => ({ ...current, [field]: value }))
    setChangedSeoFields(current => ({ ...current, [field]: true }))
  }

  function openEditModal(blog = null) {
    if (blog) {
      const existingSeo = blog.seo || {}
      setFormData({
        title: blog.title || '',
        excerpt: blog.excerpt || '',
        thumb: blog.thumb || '',
        articleImages: Array.isArray(blog.articleImages) ? blog.articleImages : [],
        date: blog.date || new Date().toISOString().split('T')[0],
        author: blog.author || '',
        content: blog.content || ''
      })
      setSeoData({
        ...EMPTY_BLOG_SEO,
        ...existingSeo,
        indexing: existingSeo.indexing === 'noindex' ? 'noindex' : 'index'
      })
      setSelectedBlog(blog)
    } else {
      setFormData({
        title: '',
        excerpt: '',
        thumb: '',
        articleImages: [],
        date: new Date().toISOString().split('T')[0],
        author: '',
        content: ''
      })
      setSeoData({ ...EMPTY_BLOG_SEO })
      setSelectedBlog(null)
    }
    setChangedSeoFields({})
    setShowModal(true)
  }

  async function saveBlog() {
    try {
      if (formData.title.length > 35 || formData.excerpt.length > 200) {
        showToast('Title must be 35 characters or fewer and excerpt must be 200 characters or fewer', 'error')
        return
      }

      if (!formData.title || !formData.excerpt || !formData.thumb) {
        showToast('Please fill required fields (Title, Excerpt, Thumbnail)', 'error')
        return
      }

      const blogData = { ...formData }
      const changedSeoData = Object.keys(changedSeoFields).reduce((seoUpdate, field) => {
        if (changedSeoFields[field]) {
          seoUpdate[field] = seoData[field]
        }
        return seoUpdate
      }, {})

      if (Object.keys(changedSeoData).length > 0) {
        blogData.seo = changedSeoData
      }

      if (selectedBlog) {
        await apiRequest(`/api/blogs/${selectedBlog._id}`, {
          method: 'PUT',
          body: JSON.stringify(blogData)
        })
        showToast('Blog updated successfully', 'success')
      } else {
        await apiRequest('/api/blogs', {
          method: 'POST',
          body: JSON.stringify(blogData)
        })
        showToast('Blog created successfully', 'success')
      }
      setShowModal(false)
      fetchBlogs()
    } catch (error) {
      showToast(error.message, 'error')
    }
  }

  async function deleteBlog() {
    try {
      await apiRequest(`/api/blogs/${selectedBlog._id}`, { method: 'DELETE' })
      showToast('Blog deleted successfully', 'success')
      setShowDeleteModal(false)
      setSelectedBlog(null)
      fetchBlogs()
    } catch (error) {
      showToast(error.message, 'error')
    }
  }

  async function handleImageUpload(e) {
    const file = e.target.files[0]
    if (!file) return

    if (!file.type.startsWith('image/')) {
      showToast('Please upload an image file', 'error')
      return
    }

    try {
      setUploadingImage(true)
      const uploadFormData = new FormData()
      uploadFormData.append('file', file)
      const headers = authHeaders()
      
      const response = await fetch(`${API}/api/upload`, {
        method: 'POST',
        headers: headers,
        body: uploadFormData
      })

      if (response.status === 401) {
        localStorage.removeItem('admin_token')
        window.location.href = '/pukar-admin/login'
        throw new Error('Unauthorized')
      }

      if (!response.ok) {
        const error = await response.json().catch(() => ({ message: 'Upload failed' }))
        throw new Error(error.message || 'Upload failed')
      }

      const data = await response.json()
      setFormData(prev => ({ ...prev, thumb: data.path }))
      showToast('Image uploaded successfully', 'success')
    } catch (error) {
      showToast(error.message || 'Upload failed', 'error')
    } finally {
      setUploadingImage(false)
      e.target.value = '' // Reset input
    }
  }

  async function handleArticleImagesUpload(e) {
    const files = Array.from(e.target.files || [])
    if (files.length === 0) return

    const invalidFile = files.find(file => !file.type.startsWith('image/'))
    if (invalidFile) {
      showToast('Please upload image files only', 'error')
      e.target.value = ''
      return
    }

    try {
      setUploadingImage(true)
      const uploadedPaths = []

      for (const file of files) {
        const uploadFormData = new FormData()
        uploadFormData.append('file', file)
        const response = await fetch(`${API}/api/upload`, {
          method: 'POST',
          headers: authHeaders(),
          body: uploadFormData
        })

        if (response.status === 401) {
          localStorage.removeItem('admin_token')
          window.location.href = '/pukar-admin/login'
          throw new Error('Unauthorized')
        }

        if (!response.ok) {
          const error = await response.json().catch(() => ({ message: 'Upload failed' }))
          throw new Error(error.message || 'Upload failed')
        }

        const data = await response.json()
        uploadedPaths.push(data.path)
      }

      setFormData(prev => ({ ...prev, articleImages: [...prev.articleImages, ...uploadedPaths] }))
      showToast(`${uploadedPaths.length} article image${uploadedPaths.length === 1 ? '' : 's'} uploaded`, 'success')
    } catch (error) {
      showToast(error.message || 'Upload failed', 'error')
    } finally {
      setUploadingImage(false)
      e.target.value = ''
    }
  }

  function removeImage() {
    setFormData(prev => ({ ...prev, thumb: '' }))
    showToast('Image removed', 'success')
  }

  function removeArticleImage(path) {
    setFormData(prev => ({
      ...prev,
      articleImages: prev.articleImages.filter(image => image !== path)
    }))
  }

  if (loading) {
    return (
      <AdminLayout>
        <div className="admin-loading">Loading...</div>
      </AdminLayout>
    )
  }

  return (
    <AdminLayout>
      <div className="admin-space-y-6">
        <div className="admin-flex-between">
          <div className="admin-page-header">
            <h1 className="admin-page-title">Blogs Management</h1>
            <p className="admin-page-subtitle">Manage blog posts</p>
          </div>
          <button onClick={() => openEditModal()} className="admin-btn admin-btn-primary">
            + Create Blog
          </button>
        </div>

        {/* Display Order Section - Similar to Banner Settings */}
        <div className="admin-card">
          <div className="admin-flex-between" style={{ marginBottom: '20px' }}>
            <div>
              <h2 style={{ fontSize: '20px', fontWeight: 'bold', marginBottom: '4px' }}>Display Order</h2>
              <p className="admin-text-gray-600" style={{ fontSize: '14px' }}>
                Control the order in which blogs appear on the frontend. Blogs not in this list will appear after ordered blogs.
              </p>
            </div>
            <button onClick={saveDisplayOrder} className="admin-btn admin-btn-primary">
              Save Order
            </button>
          </div>

          {displayOrder.blogOrder.length === 0 ? (
            <div className="admin-text-center" style={{ padding: '40px', color: '#6b7280' }}>
              No blogs in display order. Blogs will appear in default order (newest first).
            </div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))', gap: '16px' }}>
              {displayOrder.blogOrder.map((blogId, index) => {
                const blog = blogs.find(b => (b._id === blogId || b._id?.toString() === blogId.toString()))
                if (!blog) return null
                
                return (
                  <div key={blogId} className="admin-card" style={{ padding: '12px' }}>
                    <div style={{ display: 'flex', gap: '12px', marginBottom: '8px' }}>
                      {blog.thumb && (
                        <img
                          src={getImageUrl(blog.thumb, 300)}
                          alt={blog.title}
                          loading="lazy"
                          decoding="async"
                          style={{ width: '60px', height: '60px', objectFit: 'cover', borderRadius: '6px' }}
                          onError={(e) => { e.target.style.display = 'none' }}
                        />
                      )}
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontWeight: '600', fontSize: '14px', marginBottom: '4px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {blog.title}
                        </div>
                        <div className="admin-text-xs admin-text-gray-600">
                          {blog.author || 'N/A'} • {blog.date || 'N/A'}
                        </div>
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: '4px', flexWrap: 'wrap' }}>
                      <button
                        onClick={() => moveBlogInOrder(blogId, 'up')}
                        disabled={index === 0}
                        className="admin-btn admin-btn-ghost"
                        style={{ padding: '4px 8px', fontSize: '11px', flex: 1, opacity: index === 0 ? 0.4 : 1 }}
                      >
                        ↑
                      </button>
                      <button
                        onClick={() => moveBlogInOrder(blogId, 'down')}
                        disabled={index === displayOrder.blogOrder.length - 1}
                        className="admin-btn admin-btn-ghost"
                        style={{ padding: '4px 8px', fontSize: '11px', flex: 1, opacity: index === displayOrder.blogOrder.length - 1 ? 0.4 : 1 }}
                      >
                        ↓
                      </button>
                      <button
                        onClick={() => removeBlogFromOrder(blogId)}
                        className="admin-btn admin-btn-danger"
                        style={{ padding: '4px 8px', fontSize: '11px', flex: 1 }}
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                )
              })}
            </div>
          )}

          {/* Add Blogs to Order */}
          <div style={{ marginTop: '24px', paddingTop: '24px', borderTop: '1px solid #e5e7eb' }}>
            <h3 style={{ fontSize: '16px', fontWeight: '600', marginBottom: '12px' }}>Add Blogs to Display Order</h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '12px' }}>
              {blogs
                .filter(blog => !displayOrder.blogOrder.find(id => id === blog._id || id?.toString() === blog._id?.toString()))
                .map(blog => (
                  <div key={blog._id} className="admin-card" style={{ padding: '12px', cursor: 'pointer' }} onClick={() => addBlogToOrder(blog._id)}>
                    <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                      {blog.thumb && (
                        <img
                          src={getImageUrl(blog.thumb, 300)}
                          alt={blog.title}
                          loading="lazy"
                          decoding="async"
                          style={{ width: '40px', height: '40px', objectFit: 'cover', borderRadius: '4px' }}
                          onError={(e) => { e.target.style.display = 'none' }}
                        />
                      )}
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontWeight: '600', fontSize: '13px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {blog.title}
                        </div>
                        <div className="admin-text-xs admin-text-gray-600">{blog.author || 'N/A'}</div>
                      </div>
                    </div>
                    <button className="admin-btn admin-btn-ghost" style={{ width: '100%', marginTop: '8px', padding: '4px 8px', fontSize: '12px' }}>
                      + Add to Order
                    </button>
                  </div>
                ))}
            </div>
          </div>
        </div>

        {/* Blogs Table */}
        <div className="admin-table-container">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Blog</th>
                <th>Author</th>
                <th>Date</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {blogs.length === 0 ? (
                <tr>
                  <td colSpan="4" className="admin-text-center" style={{ padding: '40px' }}>
                    No blogs found
                  </td>
                </tr>
              ) : (
                blogs.map(blog => (
                  <tr key={blog._id}>
                    <td>
                      <div className="admin-flex" style={{ gap: '12px', alignItems: 'center' }}>
                        {blog.thumb && (
                          <img
                            src={getImageUrl(blog.thumb, 300)}
                            alt={blog.title}
                            loading="lazy"
                            decoding="async"
                            style={{ width: '60px', height: '60px', objectFit: 'cover', borderRadius: '6px' }}
                            onError={(e) => { e.target.style.display = 'none' }}
                          />
                        )}
                        <div>
                          <div style={{ fontWeight: '600', marginBottom: '4px' }}>{blog.title}</div>
                          <div className="admin-text-sm admin-text-gray-600" style={{ maxWidth: '400px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {blog.excerpt}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="admin-text-gray-600">{blog.author || 'N/A'}</td>
                    <td className="admin-text-gray-600">{blog.date || 'N/A'}</td>
                    <td>
                      <div className="admin-flex admin-gap-3" style={{ flexWrap: 'wrap', gap: '4px' }}>
                        {displayOrder.blogOrder.find(id => id === blog._id || id?.toString() === blog._id?.toString()) ? (
                          <span className="admin-badge admin-badge-info" style={{ fontSize: '11px', padding: '2px 6px' }}>
                            In Order
                          </span>
                        ) : (
                          <button
                            onClick={() => addBlogToOrder(blog._id)}
                            className="admin-btn admin-btn-ghost"
                            style={{ padding: '4px 8px', fontSize: '11px' }}
                            title="Add to display order"
                          >
                            + Order
                          </button>
                        )}
                        <button 
                          onClick={() => openEditModal(blog)} 
                          className="admin-btn admin-btn-ghost"
                          style={{ padding: '6px 12px', fontSize: '13px' }}
                        >
                          Edit
                        </button>
                        <button 
                          onClick={() => { setSelectedBlog(blog); setShowDeleteModal(true) }} 
                          className="admin-btn admin-btn-danger"
                          style={{ padding: '6px 12px', fontSize: '13px' }}
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Edit/Create Modal */}
        <Modal
          isOpen={showModal}
          onClose={() => setShowModal(false)}
          title={selectedBlog ? 'Edit Blog' : 'Create Blog'}
          size="xl"
        >
          <div className="admin-space-y-4" style={{ maxHeight: '70vh', overflowY: 'auto' }}>
            <div className="admin-form-group">
              <label className="admin-label" htmlFor="blog-title">Title * (max 35 characters)</label>
              <input
                id="blog-title"
                type="text"
                value={formData.title}
                onChange={e => setFormData({ ...formData, title: e.target.value })}
                className="admin-input"
                maxLength={35}
                required
              />
              <div className="admin-character-count" aria-live="polite">
                {formData.title.length}/35 characters
              </div>
            </div>

            <div className="admin-form-group">
              <label className="admin-label" htmlFor="blog-excerpt">Excerpt * (max 200 characters)</label>
              <textarea
                id="blog-excerpt"
                value={formData.excerpt}
                onChange={e => setFormData({ ...formData, excerpt: e.target.value })}
                rows={2}
                className="admin-textarea"
                maxLength={200}
                required
              />
              <div className="admin-character-count" aria-live="polite">
                {formData.excerpt.length}/200 characters
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
              <div className="admin-form-group">
                <label className="admin-label">Author</label>
                <input
                  type="text"
                  value={formData.author}
                  onChange={e => setFormData({ ...formData, author: e.target.value })}
                  className="admin-input"
                />
              </div>
              <div className="admin-form-group">
                <label className="admin-label">Date</label>
                <input
                  type="date"
                  value={formData.date}
                  onChange={e => setFormData({ ...formData, date: e.target.value })}
                  className="admin-input"
                />
              </div>
            </div>

            <div className="admin-form-group">
              <label className="admin-label">Thumbnail Image *</label>
              <input
                type="file"
                accept="image/*"
                onChange={handleImageUpload}
                className="admin-input"
                disabled={uploadingImage}
                style={{ padding: '8px' }}
              />
              {uploadingImage && <div style={{ marginTop: '8px', color: '#6b7280' }}>Uploading...</div>}
              {formData.thumb && (
                <div style={{ marginTop: '12px', position: 'relative', display: 'inline-block' }}>
                  <img 
                    src={getImageUrl(formData.thumb, 400)}
                    alt="Preview" 
                    loading="lazy"
                    decoding="async"
                    style={{ maxWidth: '200px', maxHeight: '150px', objectFit: 'cover', borderRadius: '6px', border: '1px solid #e5e7eb' }} 
                  />
                  <button
                    type="button"
                    onClick={removeImage}
                    className="admin-btn admin-btn-danger"
                    style={{
                      position: 'absolute',
                      top: '4px',
                      right: '4px',
                      padding: '4px 8px',
                      fontSize: '12px',
                      borderRadius: '4px',
                      background: 'rgba(220, 38, 38, 0.9)',
                      color: 'white',
                      border: 'none',
                      cursor: 'pointer',
                      zIndex: 10
                    }}
                    title="Remove image"
                  >
                    × Remove
                  </button>
                  <div style={{ marginTop: '8px', fontSize: '12px', color: '#6b7280' }}>Current: {formData.thumb}</div>
                </div>
              )}

            </div>
            <div className="admin-form-group">
              <label className="admin-label">Article Images (optional)</label>
              <p className="admin-text-gray-600" style={{ fontSize: '13px', margin: '0 0 8px' }}>
                Add extra photos to display inside the article. You can select multiple images.
              </p>
              <input
                type="file"
                accept="image/*"
                multiple
                onChange={handleArticleImagesUpload}
                className="admin-input"
                disabled={uploadingImage}
                style={{ padding: '8px' }}
              />
              {formData.articleImages.length > 0 && (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(120px, 1fr))', gap: '10px', marginTop: '12px' }}>
                  {formData.articleImages.map(image => (
                    <div key={image} style={{ position: 'relative' }}>
                      <img
                        src={getImageUrl(image, 300)}
                        alt="Article preview"
                        loading="lazy"
                        decoding="async"
                        style={{ width: '100%', height: '90px', objectFit: 'cover', borderRadius: '6px', border: '1px solid #e5e7eb' }}
                      />
                      <button
                        type="button"
                        onClick={() => removeArticleImage(image)}
                        className="admin-btn admin-btn-danger"
                        style={{ position: 'absolute', top: '4px', right: '4px', padding: '2px 6px', fontSize: '11px' }}
                        title="Remove article image"
                      >
                        ×
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <details
              style={{ padding: '16px', border: '1px solid #e5e7eb', borderRadius: '10px', background: '#f9fafb' }}
            >
              <summary style={{ cursor: 'pointer', fontSize: '16px', fontWeight: '700', color: '#111827' }}>
                SEO Settings
              </summary>
              <p style={{ margin: '12px 0 16px', color: '#6b7280', fontSize: '13px' }}>
                SEO fields are optional. Leave them unchanged to use automatic defaults or generic SEO settings.
              </p>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                <div className="admin-form-group">
                  <label className="admin-label">
                    SEO Title <span style={{ fontWeight: 400 }}>({seoData.metaTitle.length}/60)</span>
                  </label>
                  <input
                    type="text"
                    value={seoData.metaTitle}
                    onChange={e => updateSeoField('metaTitle', e.target.value)}
                    className="admin-input"
                    placeholder="Custom title for search engines"
                  />
                </div>

                <div className="admin-form-group">
                  <label className="admin-label">Focus Keyword</label>
                  <input
                    type="text"
                    value={seoData.focusKeyword}
                    onChange={e => updateSeoField('focusKeyword', e.target.value)}
                    className="admin-input"
                    placeholder="Main phrase people may search for"
                  />
                </div>

                <div className="admin-form-group" style={{ gridColumn: '1 / -1' }}>
                  <label className="admin-label">
                    Meta Description <span style={{ fontWeight: 400 }}>({seoData.metaDescription.length}/160)</span>
                  </label>
                  <textarea
                    value={seoData.metaDescription}
                    onChange={e => updateSeoField('metaDescription', e.target.value)}
                    rows={3}
                    className="admin-textarea"
                    placeholder="Short summary for search engine results"
                  />
                </div>

                <div className="admin-form-group">
                  <label className="admin-label">Open Graph Title</label>
                  <input
                    type="text"
                    value={seoData.ogTitle}
                    onChange={e => updateSeoField('ogTitle', e.target.value)}
                    className="admin-input"
                    placeholder="Title for social media sharing"
                  />
                </div>

                <div className="admin-form-group">
                  <label className="admin-label">Open Graph Image URL</label>
                  <input
                    type="text"
                    value={seoData.ogImage}
                    onChange={e => updateSeoField('ogImage', e.target.value)}
                    className="admin-input"
                    placeholder="/images/blog-social-image.jpg"
                  />
                </div>

                <div className="admin-form-group" style={{ gridColumn: '1 / -1' }}>
                  <label className="admin-label">Open Graph Description</label>
                  <textarea
                    value={seoData.ogDescription}
                    onChange={e => updateSeoField('ogDescription', e.target.value)}
                    rows={3}
                    className="admin-textarea"
                    placeholder="Description for social media sharing"
                  />
                </div>

                <div className="admin-form-group" style={{ gridColumn: '1 / -1' }}>
                  <label className="admin-label">Search visibility</label>
                  <select
                    value={seoData.indexing}
                    onChange={e => updateSeoField('indexing', e.target.value)}
                    className="admin-select"
                  >
                    <option value="index">Index</option>
                    <option value="noindex">Noindex</option>
                  </select>
                </div>
              </div>
            </details>

            <div className="admin-form-group">
              <label className="admin-label">Content</label>
              <RichTextEditor
                value={formData.content}
                onChange={value => setFormData({ ...formData, content: value })}
                placeholder="Write your blog content here..."
              />
            </div>

            <div style={{ borderTop: '1px solid #e5e7eb', paddingTop: '16px', display: 'flex', justifyContent: 'flex-end', gap: '12px' }}>
              <button
                onClick={() => setShowModal(false)}
                className="admin-btn admin-btn-ghost"
              >
                Cancel
              </button>
              <button
                onClick={saveBlog}
                className="admin-btn admin-btn-primary"
              >
                Save Blog
              </button>
            </div>
          </div>
        </Modal>

        <ConfirmModal
          isOpen={showDeleteModal}
          onClose={() => { setShowDeleteModal(false); setSelectedBlog(null) }}
          onConfirm={deleteBlog}
          title="Delete Blog"
          message={`Are you sure you want to delete "${selectedBlog?.title}"? This action cannot be undone.`}
          confirmText="Delete"
          danger
        />
      </div>

      {toasts.map(toast => (
        <Toast key={toast.id} message={toast.message} type={toast.type} onClose={() => removeToast(toast.id)} />
      ))}
    </AdminLayout>
  )
}
