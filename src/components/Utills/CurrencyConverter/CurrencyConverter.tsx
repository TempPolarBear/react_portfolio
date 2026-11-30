import { useEffect, useState } from "react"
import { http } from "@/services/http"

type Rate = {
  date: string
  base: string
  quote: string
  rate: number
}

const FRANKFURTER_API_BASE_URL = "https://api.frankfurter.dev/v2"

function CurrencyConverter() {
  const [rates, setRates] = useState<Rate[]>([])
  const [base, setBase] = useState("")
  const [quote, setQuote] = useState("")
  const [exchange, setExchange] = useState<Rate>()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string>()

  async function getRates() {
    const response = await http.get(`${FRANKFURTER_API_BASE_URL}/rates`)
    const rates = await response.json<Rate[]>()
    setRates(rates)
  }

  async function handleRates() {
    try{
      await getRates()
    }
    catch (error) {
      console.error("Error fetching rates:", error)
    }
  }

  async function getExchange(baseCurrency: string, quoteCurrency: string): Promise<Rate> {
    return http
      .get<Rate>(`${FRANKFURTER_API_BASE_URL}/rate/${baseCurrency}/${quoteCurrency}`)
      .json<Rate>()
  }

  function handleExchange() {
    setLoading(true)
    setError(undefined)

    getExchange(base, quote)
      .then(setExchange)
      .catch((requestError: unknown) => {
        setError(requestError instanceof Error ? requestError.message : "Неизвестная ошибка")
      })
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    handleRates()
  }, [])

  return (
    <div>
      <label htmlFor="base-currency">Из валюты</label>
      <select
        id="base-currency"
        value={base}
        onChange={(event) => setBase(event.target.value)}
      >
        <option value="">Выбери валюту</option>
        {[...new Set(rates.map((item) => item.base))].map((currency) => (
          <option key={currency} value={currency}>
            {currency}
          </option>
        ))}
      </select>

      <label htmlFor="quote-currency">В валюту</label>
      <select
        id="quote-currency"
        value={quote}
        onChange={(event) => setQuote(event.target.value)}
      >
        <option value="">Выбери валюту</option>
        {[...new Set(rates.map((item) => item.quote))].map((currency) => (
          <option key={currency} value={currency}>
            {currency}
          </option>
        ))}
      </select>

      <button type="button" onClick={handleExchange} disabled={!base || !quote}>
        Показать курс
      </button>

      {loading ? <p>Загрузка...</p> : null}
      {error ? <p className="text-danger">Не удалось получить курс: {error}</p> : null}
      {exchange ? (
        <p>
          Курс {exchange.base} к {exchange.quote}: {exchange.rate}
        </p>
      ) : null}
    </div>
  )
}

export default CurrencyConverter
