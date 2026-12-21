import { useState } from 'react'

interface ProductOption {
  name: string
  brand: string
  price: string
  description: string
  category: string
}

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
  description?: string
}

export default function App() {
  const [apiKey, setApiKey] = useState(localStorage.getItem('geminiKey') || '')
  const [showSettings, setShowSettings] = useState(false)
  const [query, setQuery] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [options, setOptions] = useState<ProductOption[]>([])
  const [result, setResult] = useState<ProductResult | null>(null)

  const saveApiKey = () => {
    const key = apiKey.trim()
    if (key) {
      localStorage.setItem('geminiKey', key)
      setShowSettings(false)
    } else {
      localStorage.removeItem('geminiKey')
    }
  }

  const searchProducts = async () => {
    const key = localStorage.getItem('geminiKey')
    if (!key) {
      setError('Add your free Gemini API key in Settings to search products.')
      setShowSettings(true)
      return
    }
    if (!query.trim()) return

    setLoading(true)
    setError('')
    setOptions([])
    setResult(null)

    const prompt = `You are helping a shopper. Perform a realistic Google Shopping / product search for: "${query.trim()}"

Return the top 5 real, currently available matching products (existing brands and models only).
For each include approximate current USD price, brand, short description, and category.

Respond ONLY with valid JSON array of objects exactly like:
[
  {
    "name": "Exact product name",
    "brand": "Brand",
    "price": "$XX",
    "description": "Short key facts",
    "category": "Category"
  }
]`

    try {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent?key=${key}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }]
          })
        }
      )

      const data = await res.json()
      if (!res.ok || !data.candidates?.[0]?.content?.parts?.[0]?.text) {
        throw new Error(data.error?.message || 'Search failed')
      }

      let text = data.candidates[0].content.parts[0].text
      text = text.replace(/```json|```/g, '').trim()
      const parsed: ProductOption[] = JSON.parse(text)
      setOptions(parsed.slice(0, 6))
    } catch (err: any) {
      setError(err.message || 'Could not fetch product options. Check API key.')
    } finally {
      setLoading(false)
    }
  }

  const selectProduct = async (product: ProductOption) => {
    const key = localStorage.getItem('geminiKey')
    if (!key) return

    setLoading(true)
    setError('')
    setResult(null)

    const prompt = `You are a product expert. The user selected this product:
Name: ${product.name}
Brand: ${product.brand}
Price: ${product.price}
Description: ${product.description}
Category: ${product.category}

Provide key features and a realistic price range.
Then list 4 real alternative products a shopper would actually consider (existing brands/models only).
For each alternative give approximate current price, key differences, one pro, one con, and a good search term.

Respond ONLY with valid JSON:
{
  "name": "...",
  "brand": "...",
  "category": "...",
  "features": ["..."],
  "priceRange": "$X - $Y",
  "description": "...",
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
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent?key=${key}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }]
          })
        }
      )

      const data = await res.json()
      if (!res.ok || !data.candidates?.[0]?.content?.parts?.[0]?.text) {
        throw new Error(data.error?.message || 'Comparison failed')
      }

      let text = data.candidates[0].content.parts[0].text
      text = text.replace(/```json|```/g, '').trim()
      const parsed: ProductResult = JSON.parse(text)
      setResult(parsed)
      setOptions([])
    } catch (err: any) {
      setError(err.message || 'Failed to generate comparison.')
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
            Type a product. Compare real alternatives.
          </h2>
          <p className="text-slate-400 max-w-xl mx-auto">
            Food, razors, electronics, cars — search, pick the exact product, then see real similar options.
          </p>
        </section>

        <form
          onSubmit={e => { e.preventDefault(); searchProducts() }}
          className="max-w-2xl mx-auto mb-10"
        >
          <div className="flex gap-2">
            <input
              type="text"
              value={query}
              onChange={e => setQuery(e.target.value)}
              placeholder="e.g. Gillette Fusion5 razor, Toyota Camry, oat milk..."
              className="flex-1 px-4 py-3 rounded-xl bg-slate-900 border border-slate-700 focus:border-indigo-500 outline-none"
            />
            <button
              type="submit"
              disabled={loading || !query.trim()}
              className="px-6 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 font-medium disabled:opacity-50"
            >
              Search
            </button>
          </div>
        </form>

        {loading && (
          <div className="text-center py-12">
            <div className="inline-block w-10 h-10 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin" />
            <p className="mt-4 text-slate-400">
              {options.length ? 'Generating comparison...' : 'Searching real products...'}
            </p>
          </div>
        )}

        {error && (
          <div className="mb-6 p-4 rounded-xl bg-red-900/40 border border-red-700 text-red-200 max-w-2xl mx-auto">
            {error}
          </div>
        )}

        {options.length > 0 && !result && (
          <div className="mb-10">
            <h3 className="text-lg font-semibold mb-4 text-center">Select the exact product</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-w-4xl mx-auto">
              {options.map((opt, i) => (
                <button
                  key={i}
                  onClick={() => selectProduct(opt)}
                  className="text-left p-5 rounded-2xl bg-slate-900 border border-slate-800 hover:border-indigo-500 transition"
                >
                  <div className="text-xs text-indigo-400">{opt.category}</div>
                  <div className="font-semibold mt-1">{opt.name}</div>
                  <div className="text-sm text-slate-400">{opt.brand}</div>
                  <div className="mt-2 text-green-400 font-medium">{opt.price}</div>
                  <p className="text-sm text-slate-300 mt-2">{opt.description}</p>
                </button>
              ))}
            </div>
          </div>
        )}

        {result && (
          <div className="space-y-8">
            <div className="bg-slate-900 rounded-2xl p-6 border border-slate-800">
              <div className="text-xs text-indigo-400 mb-1">{result.category}</div>
              <h3 className="text-2xl font-bold">{result.name}</h3>
              {result.brand && <p className="text-slate-400">{result.brand}</p>}
              <p className="mt-2 text-lg font-semibold text-green-400">{result.priceRange}</p>
              <ul className="mt-3 text-sm text-slate-300 list-disc list-inside">
                {result.features.map((f, i) => <li key={i}>{f}</li>)}
              </ul>
              {result.description && <p className="mt-2 text-sm text-slate-400">{result.description}</p>}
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
                    <div className="mt-3 flex flex-wrap gap-2 text-xs">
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

            <div className="text-center">
              <button
                onClick={() => { setResult(null); setOptions([]); setQuery('') }}
                className="px-6 py-2 rounded-lg bg-slate-800 hover:bg-slate-700"
              >
                New search
              </button>
            </div>
          </div>
        )}
      </main>

      {showSettings && (
        <div className="fixed inset-0 bg-black/70 z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900 rounded-2xl p-6 max-w-md w-full border border-slate-700">
            <h3 className="text-lg font-semibold mb-4">Gemini API Key (required)</h3>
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
              Stored only in your browser. Used to fetch real product options and comparisons.
            </p>
            <div className="flex gap-2">
              <button onClick={saveApiKey} className="flex-1 py-2 rounded-lg bg-indigo-600 font-medium">Save</button>
              <button onClick={() => setShowSettings(false)} className="flex-1 py-2 rounded-lg bg-slate-800">Cancel</button>
            </div>
          </div>
        </div>
      )}

      <footer className="text-center text-xs text-slate-600 py-8">
        Producto · Type a product, compare real alternatives · React + TypeScript
      </footer>
    </div>
  )
}
