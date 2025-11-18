class MediaConverterWeb {
	constructor() {
		// Получаем данные из глобальной переменной, которую установим в шаблоне
		this.videoFormats = window.mediaConverterData?.videoFormats || [
			'mp4',
			'avi',
			'mkv',
			'mov',
			'webm',
			'flv',
			'wmv',
		]
		this.audioFormats = window.mediaConverterData?.audioFormats || [
			'mp3',
			'wav',
			'aac',
			'flac',
			'ogg',
			'm4a',
		]
		this.currentFile = null
		this.init()
	}

	init() {
		this.bindEvents()
		this.updateFormatOptions('video')
	}

	bindEvents() {
		// Изменение типа операции
		const operationRadios = document.querySelectorAll(
			'input[name="operation_type"]'
		)
		operationRadios.forEach(radio => {
			radio.addEventListener('change', e => {
				this.updateFormatOptions(e.target.value)
				this.updateConvertButtonText(e.target.value)
			})
		})

		// Выбор файла
		const fileInput = document.getElementById('file_input')
		if (fileInput) {
			fileInput.addEventListener('change', e => {
				this.handleFileSelect(e)
			})
		}

		// Кнопка конвертации
		const convertBtn = document.getElementById('convert_btn')
		if (convertBtn) {
			convertBtn.addEventListener('click', () => {
				this.convertFile()
			})
		}
	}

	updateFormatOptions(operationType) {
		const formatSelect = document.getElementById('format_select')
		if (!formatSelect) return

		formatSelect.innerHTML = ''

		const formats =
			operationType === 'video' ? this.videoFormats : this.audioFormats
		const defaultFormat = operationType === 'video' ? 'mp4' : 'mp3'

		formats.forEach(format => {
			const option = document.createElement('option')
			option.value = format
			option.textContent = format.toUpperCase()
			if (format === defaultFormat) {
				option.selected = true
			}
			formatSelect.appendChild(option)
		})
	}

	updateConvertButtonText(operationType) {
		const convertText = document.getElementById('convert_text')
		if (convertText) {
			convertText.textContent =
				operationType === 'video' ? 'Конвертировать видео' : 'Извлечь аудио'
		}
	}

	handleFileSelect(event) {
		const file = event.target.files[0]
		if (!file) return

		this.currentFile = file

		// Показываем информацию о файле
		const fileInfo = document.getElementById('file_info')
		const fileName = document.getElementById('file_name')
		const convertBtn = document.getElementById('convert_btn')

		if (fileName) {
			fileName.textContent = `📄 ${file.name} (${this.formatFileSize(
				file.size
			)})`
		}
		if (fileInfo) {
			fileInfo.style.display = 'block'
		}
		if (convertBtn) {
			convertBtn.disabled = false
		}

		// Скрываем предыдущие результаты
		this.hideResults()
	}

	formatFileSize(bytes) {
		if (bytes === 0) return '0 Bytes'
		const k = 1024
		const sizes = ['Bytes', 'KB', 'MB', 'GB']
		const i = Math.floor(Math.log(bytes) / Math.log(k))
		return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
	}

	async convertFile() {
		if (!this.currentFile) return

		const operationTypeElement = document.querySelector(
			'input[name="operation_type"]:checked'
		)
		const formatSelect = document.getElementById('format_select')
		const convertBtn = document.getElementById('convert_btn')

		if (!operationTypeElement || !formatSelect || !convertBtn) return

		const operationType = operationTypeElement.value
		const outputFormat = formatSelect.value

		// Блокируем кнопку и показываем прогресс
		convertBtn.disabled = true
		this.showProgress()

		try {
			const formData = new FormData()
			formData.append('file', this.currentFile)
			formData.append('operation_type', operationType)
			formData.append('output_format', outputFormat)

			const response = await fetch('/convert', {
				method: 'POST',
				body: formData,
			})

			const result = await response.json()

			if (result.success) {
				this.showSuccess(
					result.message,
					result.download_url,
					result.download_filename
				)
			} else {
				this.showError(result.message)
			}
		} catch (error) {
			this.showError('Ошибка сети: ' + error.message)
		} finally {
			this.hideProgress()
			if (convertBtn) {
				convertBtn.disabled = false
			}
		}
	}

	showProgress() {
		const progressSection = document.getElementById('progress_section')
		const progressBar = document.getElementById('progress_bar')
		const progressText = document.getElementById('progress_text')

		if (progressSection) progressSection.style.display = 'block'
		if (progressBar) progressBar.style.width = '0%'
		if (progressText) progressText.textContent = 'Отправка файла на сервер...'

		// Анимация прогресса
		let progress = 0
		const interval = setInterval(() => {
			progress += Math.random() * 10
			if (progress >= 90) {
				clearInterval(interval)
				if (progressBar) progressBar.style.width = '90%'
				if (progressText) progressText.textContent = 'Обработка на сервере...'
			} else {
				if (progressBar) progressBar.style.width = progress + '%'
			}
		}, 200)
	}

	hideProgress() {
		const progressSection = document.getElementById('progress_section')
		const progressBar = document.getElementById('progress_bar')

		if (progressBar) progressBar.style.width = '100%'
		setTimeout(() => {
			if (progressSection) progressSection.style.display = 'none'
		}, 500)
	}

	showSuccess(message, downloadUrl, filename) {
		const resultSection = document.getElementById('result_section')
		const successAlert = document.getElementById('success_alert')
		const successMessage = document.getElementById('success_message')
		const downloadLink = document.getElementById('download_link')

		if (successMessage) successMessage.textContent = message
		if (downloadLink) {
			downloadLink.href = downloadUrl
			downloadLink.download = filename
		}

		if (successAlert) successAlert.style.display = 'block'
		const errorAlert = document.getElementById('error_alert')
		if (errorAlert) errorAlert.style.display = 'none'
		if (resultSection) resultSection.style.display = 'block'

		// Прокрутка к результату
		if (resultSection) {
			resultSection.scrollIntoView({ behavior: 'smooth' })
		}
	}

	showError(message) {
		const resultSection = document.getElementById('result_section')
		const errorAlert = document.getElementById('error_alert')
		const errorMessage = document.getElementById('error_message')

		if (errorMessage) errorMessage.textContent = message
		if (errorAlert) errorAlert.style.display = 'block'
		const successAlert = document.getElementById('success_alert')
		if (successAlert) successAlert.style.display = 'none'
		if (resultSection) resultSection.style.display = 'block'

		// Прокрутка к результату
		if (resultSection) {
			resultSection.scrollIntoView({ behavior: 'smooth' })
		}
	}

	hideResults() {
		const resultSection = document.getElementById('result_section')
		if (resultSection) resultSection.style.display = 'none'
	}
}

// Инициализация при загрузке страницы
document.addEventListener('DOMContentLoaded', () => {
	new MediaConverterWeb()
})
