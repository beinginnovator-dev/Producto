import { useState, useRef, useEffect } from 'react'
import { Html5Qrcode } from 'html5-qrcode'

interface SimilarProduct {
  name: string
  price: string
  differences: string
  pro: string
  con: string
  search: string
}

interface ProductResult {
  name: string
  brand?: string
  category: string
  features: string[]
  priceRange: string
  similar: SimilarProduct[]
  image?: string
  description?: string
}

export default function App() {
  const [apiKey, setApiKey] = useState(localStorage.getItem('geminiKey') || '')
  const [showSettings, setShowSettings] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [result, setResult] = useState<ProductResult | null>(null)
  const [cameraActive, setCameraActive] = useState(false)
  const [barcodeActive, setBarcodeActive] = useState(false)
  const videoRef = useRef<HTMLVideoElement>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const html5QrCodeRef = useRef<Html5Qrcode | null>(null)

  useEffect(() => {
    return () => {
      stopCamera()
      stopBarcode()
    }
  }, [])

  const saveApiKey = () => {
    const key = apiKey.trim()
    if (key) {
      localStorage.setItem('geminiKey', key)
      setShowSettings(false)
    } else {
      localStorage.removeItem('geminiKey')
    }
  }

  const startCamera = async () => {
    stopBarcode()
    setError('')
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } })
      streamRef.current = stream
      if (videoRef.current) videoRef.current.srcObject = stream
      setCameraActive(true)
      setResult(null)
    } catch {
      setError('Camera access denied or unavailable. Use image upload instead.')
    }
  }

  const stopCamera = () => {
    streamRef.current?.getTracks().forEach(t => t.stop())
    streamRef.current = null
    setCameraActive(false)
  }

  const capturePhoto = () => {
    if (!videoRef.current) return
    const canvas = document.createElement('canvas')
    canvas.width = videoRef.current.videoWidth
    canvas.height = videoRef.current.videoHeight
    canvas.getContext('2d')?.drawImage(videoRef.current, 0, 0)
    const base64 = canvas.toDataURL('image/jpeg', 0.85).split(',')[1]
    stopCamera()
    analyzeWithGemini(base64, 'image/jpeg')
  }

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      const base64 = (reader.result as string).split(',')[1]
      analyzeWithGemini(base64, file.type || 'image/jpeg')
    }
    reader.readAsDataURL(file)
    e.target.value = ''
  }

  const startBarcode = async () => {
    stopCamera()
    setError('')
    setBarcodeActive(true)
    try {
      html5QrCodeRef.current = new Html5Qrcode('reader')
      await html5QrCodeRef.current.start(
        { facingMode: 'environment' },
        { fps: 10, qrbox: 250 },
        onBarcodeSuccess,
        () => {}
      )
    } catch {
      setError('Barcode scanner failed to start.')
      setBarcodeActive(false)
    }
  }

  const stopBarcode = async () => {
    if (html5QrCodeRef.current) {
      try {
        await html5QrCodeRef.current.stop()
        html5QrCodeRef.current.clear()
      } catch {}
      html5QrCodeRef.current = null
    }
    setBarcodeActive(false)
  }

  const onBarcodeSuccess = async (text: string) => {
    await stopBarcode()
    setLoading(true)
    setError('')
    try {
      const res = await fetch(`https://world.openfoodfacts.org/api/v2/product/${text}.json`)
      const data = await res.json()
      if (data.status === 1) {
        const p = data.product
        setResult({
          name: p.product_name || 'Unknown Product',
          brand: p.brands || '',
          category: p.categories_tags?.[0]?.replace('en:', '') || 'Food',
          features: [
            p.nutriscore_grade ? `Nutri-Score: ${p.nutriscore_grade.toUpperCase()}` : '',
            p.nova_group ? `NOVA group: ${p.nova_group}` : '',
          ].filter(Boolean),
          priceRange: 'Check local stores',
          description: p.ingredients_text || p.generic_name || '',
          image: p.image_front_url,
          similar: [
            {
              name: 'Store-brand alternative',
              price: 'Usually 20-40% cheaper',
              differences: 'Similar nutrition profile, different packaging',
              pro: 'Lower cost',
              con: 'Taste/texture may vary slightly',
              search: `${p.product_name || 'product'} store brand`
            },
            {
              name: 'Organic equivalent',
              price: 'Typically higher',
              differences: 'Organic ingredients, fewer additives',
              pro: 'Cleaner ingredients',
              con: 'More expensive',
              search: `organic ${p.product_name || p.categories || 'food'}`
            }
          ]
        })
      } else {
        setError(`No product found for barcode ${text}. Try scanning the packaging image instead.`)
      }
    } catch {
      setError('Failed to fetch product data.')
    } finally {
      setLoading(false)
    }
  }

  const analyzeWithGemini = async (base64: string, mime: string) => {
    const key = localStorage.getItem('geminiKey')
    if (!key) {
      setError('Please add your free Gemini API key in Settings to analyze images.')
      setShowSettings(true)
      return
    }

    setLoading(true)
    setError('')
    setResult(null)

    const prompt = `You are a product expert. Analyze the product in this image carefully.

Identify the exact product (name, brand, category).
Provide realistic key features and a current estimated price range in USD.

Then list 4 real alternative products a shopper would actually consider (existing brands/models, not invented).
For each alternative give:
- Accurate approximate current price
- Key differences from the scanned product
- One clear pro and one clear con
- A good search term for buying it

Respond ONLY with valid JSON matching this shape exactly:
{
  "name": "...",
  "brand": "...",
  "category": "...",
  "features": ["...", "..."],
  "priceRange": "$X - $Y",
  "similar": [
    {
      "name": "...",
      "price": "$...",
      "differences": "...",
      "pro": "...",
      "con": "...",
      "search": "..."
    }
  ]
}`

    try {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${key}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{
              parts: [
                { text: prompt },
                { inline_data: { mime_type: mime, data: base64 } }
              ]
            }]
          })
        }
      )

      const data = await res.json()
      if (!res.ok || !data.candidates?.[0]?.content?.parts?.[0]?.text) {
        throw new Error(data.error?.message || 'Gemini request failed')
      }

      let text = data.candidates[0].content.parts[0].text
      text = text.replace(/```json|```/g, '').trim()
      const parsed: ProductResult = JSON.parse(text)
      setResult(parsed)
    } catch (err: any) {
      setError(err.message || 'Failed to analyze product. Check your API key and try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <header className="border-b border-slate-800 bg-slate-900/80 backdrop-blur sticky top-0 z-50">
        <div className="max-w-5xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-500 flex items-center justify-center text-xl font-bold">P</div>
            <div>
              <h1 className="text-xl font-bold">Producto</h1>
              <p className="text-xs text-slate-400">Real product comparison</p>
            </div>
          </div>
          <button onClick={() => setShowSettings(true)} className="text-sm px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700">
            Settings
          </button>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 py-8">
        <section className="text-center mb-10">
          <h2 className="text-3xl md:text-4xl font-bold mb-3 bg-gradient-to-r from-indigo-400 to-purple-400 bg-clip-text text-transparent">
            Scan any product. Compare real alternatives.
          </h2>
          <p className="text-slate-400 max-w-xl mx-auto">
            Food, razors, electronics, cars — get real similar products with prices and differences.
          </p>
        </section>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
          <button onClick={startCamera} className="p-6 rounded-2xl bg-slate-900 border border-slate-800 hover:border-indigo-500 transition flex flex-col items-center gap-3">
            <div className="text-3xl">📷</div>
            <span className="font-semibold">Camera Scan</span>
          </button>
          <label className="p-6 rounded-2xl bg-slate-900 border border-slate-800 hover:border-indigo-500 transition flex flex-col items-center gap-3 cursor-pointer">
            <div className="text-3xl">📂</div>
            <span className="font-semibold">Upload Image</span>
            <input type="file" accept="image/*" className="hidden" onChange={handleFile} />
          </label>
          <button onClick={startBarcode} className="p-6 rounded-2xl bg-slate-900 border border-slate-800 hover:border-indigo-500 transition flex flex-col items-center gap-3">
            <div className="text-3xl">███</div>
            <span className="font-semibold">Barcode / QR</span>
          </button>
        </div>

        {cameraActive && (
          <div className="mb-8 relative rounded-2xl overflow-hidden bg-black aspect-video max-w-2xl mx-auto">
            <video ref={videoRef} autoPlay playsInline className="w-full h-full object-cover" />
            <div className="absolute bottom-4 left-0 right-0 flex justify-center gap-4">
              <button onClick={capturePhoto} className="px-6 py-3 rounded-full bg-white text-black font-semibold">Capture</button>
              <button onClick={stopCamera} className="px-6 py-3 rounded-full bg-slate-800">Cancel</button>
            </div>
          </div>
        )}

        {barcodeActive && (
          <div className="mb-8 max-w-md mx-auto">
            <div id="reader" className="rounded-2xl overflow-hidden" />
            <button onClick={stopBarcode} className="mt-3 w-full py-2 rounded-lg bg-slate-800">Stop Scanner</button>
          </div>
        )}

        {loading && (
          <div className="text-center py-12">
            <div className="inline-block w-10 h-10 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin" />
            <p className="mt-4 text-slate-400">Analyzing and comparing real products…</p>
          </div>
        )}

        {error && (
          <div className="mb-6 p-4 rounded-xl bg-red-900/40 border border-red-700 text-red-200">
            {error}
          </div>
        )}

        {result && (
          <div className="space-y-8">
            <div className="bg-slate-900 rounded-2xl p-6 border border-slate-800">
              <div className="flex flex-col md:flex-row gap-6">
                {result.image && <img src={result.image} alt="" className="w-40 h-40 object-contain rounded-xl bg-white" />}
                <div>
                  <div className="text-xs text-indigo-400 mb-1">{result.category}</div>
                  <h3 className="text-2xl font-bold">{result.name}</h3>
                  {result.brand && <p className="text-slate-400">{result.brand}</p>}
                  <p className="mt-2 text-lg font-semibold text-green-400">{result.priceRange}</p>
                  <ul className="mt-3 text-sm text-slate-300 list-disc list-inside">
                    {result.features.map((f, i) => <li key={i}>{f}</li>)}
                  </ul>
                  {result.description && <p className="mt-2 text-sm text-slate-400">{result.description.slice(0, 400)}{result.description.length > 400 ? '…' : ''}</p>}
                </div>
              </div>
            </div>

            <div>
              <h4 className="text-xl font-semibold mb-4">Real Alternatives</h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {result.similar.map((s, i) => (
                  <div key={i} className="bg-slate-900 rounded-2xl p-5 border border-slate-800 hover:border-indigo-500 transition">
                    <div className="flex justify-between items-start">
                      <h5 className="font-semibold">{s.name}</h5>
                      <span className="text-green-400 font-medium">{s.price}</span>
                    </div>
                    <p className="text-sm text-slate-400 mt-2">{s.differences}</p>
                    <div className="mt-3 flex gap-2 text-xs">
                      <span className="px-2 py-1 rounded bg-green-900/40 text-green-300">Pro: {s.pro}</span>
                      <span className="px-2 py-1 rounded bg-red-900/40 text-red-300">Con: {s.con}</span>
                    </div>
                    <div className="mt-4 flex gap-2">
                      <a href={`https://www.google.com/search?tbm=shop&q=${encodeURIComponent(s.search)}`} target="_blank" rel="noreferrer" className="flex-1 text-center py-2 text-sm rounded-lg bg-indigo-600 hover:bg-indigo-500">Google Shopping</a>
                      <a href={`https://www.amazon.com/s?k=${encodeURIComponent(s.search)}`} target="_blank" rel="noreferrer" className="flex-1 text-center py-2 text-sm rounded-lg bg-slate-700 hover:bg-slate-600">Amazon</a>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </main>

      {showSettings && (
        <div className="fixed inset-0 bg-black/70 z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900 rounded-2xl p-6 max-w-md w-full border border-slate-700">
            <h3 className="text-lg font-semibold mb-4">Gemini API Key (required for image scans)</h3>
            <input
              type="password"
              value={apiKey}
              onChange={e => setApiKey(e.target.value)}
              placeholder="AIza..."
              className="w-full px-3 py-2 rounded-lg bg-slate-800 border border-slate-700 mb-2"
            />
            <p className="text-xs text-slate-500 mb-4">
              Get a free key at{' '}
              <a href="https://aistudio.google.com/apikey" target="_blank" rel="noreferrer" className="text-indigo-400">Google AI Studio</a>.
              Stored only in your browser.
            </p>
            <div className="flex gap-2">
              <button onClick={saveApiKey} className="flex-1 py-2 rounded-lg bg-indigo-600 font-medium">Save</button>
              <button onClick={() => setShowSettings(false)} className="flex-1 py-2 rounded-lg bg-slate-800">Cancel</button>
            </div>
          </div>
        </div>
      )}

      <footer className="text-center text-xs text-slate-600 py-8">
        Producto · Real product comparison · React + TypeScript
      </footer>
    </div>
  )
}
