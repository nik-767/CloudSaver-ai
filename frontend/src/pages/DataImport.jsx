import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Upload, Download, FileText, CheckCircle, AlertCircle, HelpCircle } from 'lucide-react'
import * as XLSX from 'xlsx'

export default function DataImport() {
  const navigate = useNavigate()
  const [uploadStep, setUploadStep] = useState('upload') // upload, mapping, preview, success
  const [file, setFile] = useState(null)
  const [parsedData, setParsedData] = useState([])
  const [columnMapping, setColumnMapping] = useState({
    date: '',
    service: '',
    provider: '',
    cost: '',
    region: '',
    resource: ''
  })
  const [columns, setColumns] = useState([])

  const handleFileUpload = async (event) => {
    const uploadedFile = event.target.files[0]
    if (!uploadedFile) return

    setFile(uploadedFile)
    
    const reader = new FileReader()
    reader.onload = (e) => {
      try {
        let data = []
        
        // Handle CSV
        if (uploadedFile.name.endsWith('.csv')) {
          const text = e.target.result
          const rows = text.split('\n').map(row => row.split(','))
          const headers = rows[0]
          data = rows.slice(1).map(row => {
            const obj = {}
            headers.forEach((header, i) => {
              obj[header.trim()] = row[i]?.trim()
            })
            return obj
          })
          setColumns(headers.map(h => h.trim()))
        }
        // Handle Excel
        else if (uploadedFile.name.endsWith('.xlsx') || uploadedFile.name.endsWith('.xls')) {
          const workbook = XLSX.read(e.target.result, { type: 'binary' })
          const sheetName = workbook.SheetNames[0]
          const worksheet = workbook.Sheets[sheetName]
          data = XLSX.utils.sheet_to_json(worksheet)
          if (data.length > 0) {
            setColumns(Object.keys(data[0]))
          }
        }
        // Handle JSON
        else if (uploadedFile.name.endsWith('.json')) {
          data = JSON.parse(e.target.result)
          if (data.length > 0) {
            setColumns(Object.keys(data[0]))
          }
        }
        
        setParsedData(data)
        
        // Auto-detect column mappings immediately
        if (data.length > 0) {
          const detectedColumns = Object.keys(data[0])
          const autoMapping = {
            date: '',
            service: '',
            provider: '',
            cost: '',
            region: '',
            resource: ''
          }
          
          detectedColumns.forEach(col => {
            const colLower = col.toLowerCase()
            if (colLower.includes('date') || colLower.includes('time')) autoMapping.date = col
            if (colLower.includes('service') || colLower.includes('product')) autoMapping.service = col
            if (colLower.includes('provider') || colLower.includes('cloud')) autoMapping.provider = col
            if (colLower.includes('cost') || colLower.includes('charge') || colLower.includes('amount')) autoMapping.cost = col
            if (colLower.includes('region') || colLower.includes('location')) autoMapping.region = col
            if (colLower.includes('resource') || colLower.includes('instance')) autoMapping.resource = col
          })
          
          setColumnMapping(autoMapping)
          
          // If all required fields are detected, skip to preview automatically
          if (autoMapping.date && autoMapping.service && autoMapping.cost) {
            // Show brief success message before moving to preview
            const detectedFields = Object.values(autoMapping).filter(v => v).length
            console.log(`✅ Auto-detected ${detectedFields}/6 fields successfully`)
            setTimeout(() => setUploadStep('preview'), 500)
          } else {
            setUploadStep('mapping')
          }
        } else {
          setUploadStep('mapping')
        }
      } catch (error) {
        alert('Error parsing file: ' + error.message)
      }
    }
    
    if (uploadedFile.name.endsWith('.csv') || uploadedFile.name.endsWith('.json')) {
      reader.readAsText(uploadedFile)
    } else {
      reader.readAsBinaryString(uploadedFile)
    }
  }

  const handleMappingComplete = () => {
    // Auto-detect mappings
    const autoMapping = { ...columnMapping }
    columns.forEach(col => {
      const colLower = col.toLowerCase()
      if (colLower.includes('date') || colLower.includes('time')) autoMapping.date = col
      if (colLower.includes('service') || colLower.includes('product')) autoMapping.service = col
      if (colLower.includes('provider') || colLower.includes('cloud')) autoMapping.provider = col
      if (colLower.includes('cost') || colLower.includes('charge') || colLower.includes('amount')) autoMapping.cost = col
      if (colLower.includes('region') || colLower.includes('location')) autoMapping.region = col
      if (colLower.includes('resource') || colLower.includes('instance')) autoMapping.resource = col
    })
    setColumnMapping(autoMapping)
    setUploadStep('preview')
  }

  const handleImportData = () => {
    // Validate and transform data according to mapping
    const errors = []
    const transformedData = parsedData.map((row, index) => {
      // Clean and validate cost
      let costValue = row[columnMapping.cost]
      if (typeof costValue === 'string') {
        costValue = costValue.replace(/[$,\s]/g, '') // Remove $, commas, spaces
      }
      const cost = parseFloat(costValue)
      
      if (isNaN(cost)) {
        errors.push(`Row ${index + 2}: Invalid cost value "${row[columnMapping.cost]}"`)
      }
      
      return {
        date: row[columnMapping.date],
        service: row[columnMapping.service],
        provider: row[columnMapping.provider] || 'Unknown',
        cost: cost || 0,
        region: row[columnMapping.region] || 'N/A',
        resource: row[columnMapping.resource] || 'N/A'
      }
    })
    
    // Show errors if any (but still allow import)
    if (errors.length > 0 && errors.length < 10) {
      const proceed = confirm(`Found ${errors.length} data issues:\n${errors.slice(0, 5).join('\n')}\n\nContinue anyway?`)
      if (!proceed) return
    }

    // Store in localStorage for dashboard to use
    localStorage.setItem('importedCloudData', JSON.stringify(transformedData))
    localStorage.setItem('dataSource', 'imported')
    
    setUploadStep('success')
    
    // Redirect to dashboard after 2 seconds
    setTimeout(() => {
      navigate('/')
    }, 2000)
  }

  const downloadSampleCSV = () => {
    const sampleData = `Date,Provider,Service,Region,Resource,Cost
2024-10-01,AWS,EC2,us-east-1,i-0abc123,145.50
2024-10-01,AWS,RDS,us-east-1,db-prod-01,280.00
2024-10-01,AWS,S3,us-west-2,backup-bucket,45.30
2024-10-02,Azure,Virtual Machines,East US,vm-web-01,120.00
2024-10-02,GCP,Compute Engine,us-central1,instance-1,89.50
2024-10-03,AWS,EC2,us-east-1,i-0abc123,145.50
2024-10-03,AWS,Lambda,us-east-1,api-functions,12.30`

    const blob = new Blob([sampleData], { type: 'text/csv' })
    const url = window.URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'cloudsaver-sample-data.csv'
    a.click()
  }

  const downloadSampleExcel = () => {
    const sampleData = [
      { Date: '2024-10-01', Provider: 'AWS', Service: 'EC2', Region: 'us-east-1', Resource: 'i-0abc123', Cost: 145.50 },
      { Date: '2024-10-01', Provider: 'AWS', Service: 'RDS', Region: 'us-east-1', Resource: 'db-prod-01', Cost: 280.00 },
      { Date: '2024-10-01', Provider: 'AWS', Service: 'S3', Region: 'us-west-2', Resource: 'backup-bucket', Cost: 45.30 },
      { Date: '2024-10-02', Provider: 'Azure', Service: 'Virtual Machines', Region: 'East US', Resource: 'vm-web-01', Cost: 120.00 },
      { Date: '2024-10-02', Provider: 'GCP', Service: 'Compute Engine', Region: 'us-central1', Resource: 'instance-1', Cost: 89.50 }
    ]

    const ws = XLSX.utils.json_to_sheet(sampleData)
    const wb = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(wb, ws, 'Cloud Costs')
    XLSX.writeFile(wb, 'cloudsaver-sample-data.xlsx')
  }

  return (
    <div className="max-w-4xl mx-auto">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Import Your Cloud Data</h1>
        <p className="text-gray-600">
          Upload your cloud billing data in CSV, Excel, or JSON format to visualize costs and get recommendations
        </p>
      </div>

      {/* Progress Steps */}
      <div className="mb-8 flex items-center justify-between">
        {['Upload', 'Map Columns', 'Preview', 'Complete'].map((step, index) => (
          <div key={step} className="flex items-center">
            <div className={`flex items-center justify-center w-10 h-10 rounded-full ${
              index === ['upload', 'mapping', 'preview', 'success'].indexOf(uploadStep) ? 'bg-primary-600 text-white' :
              index < ['upload', 'mapping', 'preview', 'success'].indexOf(uploadStep) ? 'bg-green-500 text-white' :
              'bg-gray-200 text-gray-500'
            }`}>
              {index < ['upload', 'mapping', 'preview', 'success'].indexOf(uploadStep) ? <CheckCircle className="h-6 w-6" /> : index + 1}
            </div>
            <span className="ml-2 text-sm font-medium text-gray-700">{step}</span>
            {index < 3 && <div className="w-16 h-0.5 bg-gray-300 mx-4" />}
          </div>
        ))}
      </div>

      {/* Upload Step */}
      {uploadStep === 'upload' && (
        <div className="space-y-6">
          {/* Sample Files */}
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
            <div className="flex items-start">
              <HelpCircle className="h-5 w-5 text-blue-600 mt-0.5 mr-3" />
              <div className="flex-1">
                <h3 className="text-sm font-semibold text-blue-900 mb-2">Need a template?</h3>
                <p className="text-sm text-blue-800 mb-3">Download our sample files to see the expected format:</p>
                <div className="flex gap-3">
                  <button
                    onClick={downloadSampleCSV}
                    className="inline-flex items-center px-4 py-2 bg-white border border-blue-300 rounded-md text-sm font-medium text-blue-700 hover:bg-blue-50"
                  >
                    <Download className="h-4 w-4 mr-2" />
                    Sample CSV
                  </button>
                  <button
                    onClick={downloadSampleExcel}
                    className="inline-flex items-center px-4 py-2 bg-white border border-blue-300 rounded-md text-sm font-medium text-blue-700 hover:bg-blue-50"
                  >
                    <Download className="h-4 w-4 mr-2" />
                    Sample Excel
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Upload Area */}
          <div className="bg-white rounded-lg shadow-sm border-2 border-dashed border-gray-300 p-12 text-center hover:border-primary-500 transition-colors">
            <Upload className="h-16 w-16 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-gray-900 mb-2">Upload your cloud billing data</h3>
            <p className="text-sm text-gray-600 mb-4">
              Supports CSV, Excel (.xlsx, .xls), and JSON formats
            </p>
            <label className="inline-flex items-center px-6 py-3 bg-primary-600 text-white font-medium rounded-lg hover:bg-primary-700 cursor-pointer">
              <FileText className="h-5 w-5 mr-2" />
              Choose File
              <input
                type="file"
                accept=".csv,.xlsx,.xls,.json"
                onChange={handleFileUpload}
                className="hidden"
              />
            </label>
            {file && (
              <div className="mt-4 text-sm text-gray-700">
                Selected: <span className="font-medium">{file.name}</span>
              </div>
            )}
          </div>

          {/* Expected Format */}
          <div className="bg-white rounded-lg shadow-sm p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-3">Expected Data Format</h3>
            <p className="text-sm text-gray-600 mb-4">Your file should contain these columns (names can vary):</p>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <span className="inline-block px-2 py-1 bg-green-100 text-green-800 text-xs font-medium rounded">Required</span>
                <ul className="mt-2 space-y-1 text-sm text-gray-700">
                  <li>• <strong>Date</strong> - Transaction date</li>
                  <li>• <strong>Cost/Amount</strong> - Billing amount</li>
                  <li>• <strong>Service</strong> - Cloud service name</li>
                </ul>
              </div>
              <div>
                <span className="inline-block px-2 py-1 bg-blue-100 text-blue-800 text-xs font-medium rounded">Optional</span>
                <ul className="mt-2 space-y-1 text-sm text-gray-700">
                  <li>• <strong>Provider</strong> - AWS, Azure, GCP</li>
                  <li>• <strong>Region</strong> - us-east-1, etc.</li>
                  <li>• <strong>Resource</strong> - Instance ID, bucket name</li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Mapping Step */}
      {uploadStep === 'mapping' && (
        <div className="space-y-6">
          <div className="bg-white rounded-lg shadow-sm p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Map Your Columns</h3>
            <p className="text-sm text-gray-600 mb-6">
              Match your file columns to CloudSaver fields. We've auto-detected some mappings.
            </p>

            <div className="space-y-4">
              {Object.keys(columnMapping).map((field) => (
                <div key={field} className="flex items-center">
                  <label className="w-40 text-sm font-medium text-gray-700 capitalize">
                    {field}
                    {['date', 'service', 'cost'].includes(field) && (
                      <span className="text-red-500 ml-1">*</span>
                    )}
                  </label>
                  <select
                    value={columnMapping[field]}
                    onChange={(e) => setColumnMapping({ ...columnMapping, [field]: e.target.value })}
                    className="flex-1 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500"
                  >
                    <option value="">-- Select column --</option>
                    {columns.map((col) => (
                      <option key={col} value={col}>{col}</option>
                    ))}
                  </select>
                </div>
              ))}
            </div>

            <div className="mt-6 flex justify-between">
              <button
                onClick={() => setUploadStep('upload')}
                className="px-4 py-2 text-gray-700 hover:text-gray-900"
              >
                ← Back
              </button>
              <button
                onClick={handleMappingComplete}
                disabled={!columnMapping.date || !columnMapping.cost || !columnMapping.service}
                className="px-6 py-2 bg-primary-600 text-white rounded-md hover:bg-primary-700 disabled:bg-gray-300 disabled:cursor-not-allowed"
              >
                Continue to Preview →
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Preview Step */}
      {uploadStep === 'preview' && (
        <div className="space-y-6">
          <div className="bg-white rounded-lg shadow-sm p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Preview Your Data</h3>
            <p className="text-sm text-gray-600 mb-4">
              Found <strong>{parsedData.length}</strong> records. Here's a preview of the first 5:
            </p>

            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Date</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Provider</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Service</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Region</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Cost</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {parsedData.slice(0, 5).map((row, index) => (
                    <tr key={index}>
                      <td className="px-4 py-3 text-sm text-gray-900">{row[columnMapping.date]}</td>
                      <td className="px-4 py-3 text-sm text-gray-900">{row[columnMapping.provider] || 'N/A'}</td>
                      <td className="px-4 py-3 text-sm text-gray-900">{row[columnMapping.service]}</td>
                      <td className="px-4 py-3 text-sm text-gray-900">{row[columnMapping.region] || 'N/A'}</td>
                      <td className="px-4 py-3 text-sm font-medium text-gray-900">
                        ${parseFloat(row[columnMapping.cost]).toFixed(2)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {parsedData.length > 5 && (
              <p className="mt-3 text-sm text-gray-500">... and {parsedData.length - 5} more records</p>
            )}

            <div className="mt-6 flex justify-between">
              <button
                onClick={() => setUploadStep('mapping')}
                className="px-4 py-2 text-gray-700 hover:text-gray-900"
              >
                ← Back to Mapping
              </button>
              <button
                onClick={handleImportData}
                className="px-6 py-3 bg-green-600 text-white rounded-md hover:bg-green-700 font-medium"
              >
                Import Data →
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Success Step */}
      {uploadStep === 'success' && (
        <div className="bg-white rounded-lg shadow-sm p-12 text-center">
          <CheckCircle className="h-20 w-20 text-green-500 mx-auto mb-4" />
          <h3 className="text-2xl font-bold text-gray-900 mb-2">Import Successful!</h3>
          <p className="text-gray-600 mb-6">
            Your data has been imported and is now available in the dashboard.
          </p>
          <div className="inline-flex items-center px-4 py-2 bg-gray-100 rounded-md text-sm text-gray-700">
            <FileText className="h-4 w-4 mr-2" />
            {parsedData.length} records imported
          </div>
          <p className="mt-6 text-sm text-gray-500">Redirecting to dashboard...</p>
        </div>
      )}
    </div>
  )
}
