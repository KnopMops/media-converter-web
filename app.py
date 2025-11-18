import os
import uuid
import sys
import string
import random

from flask import Flask, render_template, request, send_file, jsonify
from werkzeug.utils import secure_filename

try:
    from mcv import MediaConverter

except ImportError:
    sys.exit(1)

characters = string.ascii_letters + string.digits + string.punctuation
secret_key = ''.join(random.choice(characters) for _ in range(50))

app = Flask(__name__)
app.config['SECRET_KEY'] = secret_key
app.config['UPLOAD_FOLDER'] = 'uploads'
app.config['OUTPUT_FOLDER'] = 'outputs'
app.config['MAX_CONTENT_LENGTH'] = 500 * 1024 * 1024

os.makedirs(app.config['UPLOAD_FOLDER'], exist_ok=True)
os.makedirs(app.config['OUTPUT_FOLDER'], exist_ok=True)

converter = MediaConverter()


@app.route('/')
def index():
    return render_template('index.html',
                           ffmpeg_available=converter.ffmpeg_available,
                           video_formats=converter.supported_video_formats,
                           audio_formats=converter.supported_audio_formats)


@app.route('/convert', methods=['POST'])
def convert_file():
    try:
        if 'file' not in request.files:
            return jsonify({'success': False, 'message': 'Файл не выбран'})

        file = request.files['file']
        if file.filename == '':
            return jsonify({'success': False, 'message': 'Файл не выбран'})

        operation_type = request.form.get('operation_type', 'video')
        output_format = request.form.get('output_format', 'mp4')

        file_id = str(uuid.uuid4())
        original_filename = secure_filename(file.filename)
        input_path = os.path.join(
            app.config['UPLOAD_FOLDER'], f"{file_id}_{original_filename}")
        file.save(input_path)

        output_dir = app.config['OUTPUT_FOLDER']
        base_name = os.path.splitext(original_filename)[0]
        output_filename = f"{file_id}_{base_name}.{output_format}"
        output_path = os.path.join(output_dir, output_filename)

        if operation_type == 'video':
            success = converter.convert_video(
                input_path, output_format, output_dir)
        else:
            success = converter.extract_audio(
                input_path, output_format, output_dir)

        try:
            os.remove(input_path)
        except:
            pass

        if success:
            final_output_path = os.path.join(
                output_dir, f"{base_name}.{output_format}")

            if not os.path.exists(final_output_path):
                final_output_path = output_path

            if os.path.exists(final_output_path):
                download_filename = f"{base_name}.{output_format}"
                return jsonify({
                    'success': True,
                    'message': f"{'Конвертация видео' if operation_type == 'video' else 'Извлечение аудио'} завершена успешно!",
                    'download_url': f'/download/{os.path.basename(final_output_path)}',
                    'download_filename': download_filename
                })

            else:
                return jsonify({'success': False, 'message': 'Файл не был создан'})

        else:
            return jsonify({'success': False, 'message': 'Ошибка при конвертации'})

    except Exception as e:
        return jsonify({'success': False, 'message': f'Ошибка сервера: {str(e)}'})


@app.route('/download/<filename>')
def download_file(filename):
    try:
        file_path = os.path.join(app.config['OUTPUT_FOLDER'], filename)
        if os.path.exists(file_path):
            response = send_file(file_path, as_attachment=True)

            def cleanup():
                try:
                    os.remove(file_path)
                except:
                    pass

            response.call_on_close(cleanup)

            return response

        else:
            return "Файл не найден", 404

    except Exception as e:
        return f"Ошибка при загрузке файла: {str(e)}", 500


@app.route('/check_ffmpeg')
def check_ffmpeg():
    return jsonify({'available': converter.ffmpeg_available})


if __name__ == '__main__':
    app.run(debug=True, host='0.0.0.0', port=5000)
