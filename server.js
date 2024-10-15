const express = require('express')
const axios = require('axios')
const tar = require('tar')
const fs = require('fs-extra')
const path = require('path')

const app = express()
const PORT = process.env.PORT || 3000

const BASE_URL = 'https://expo.dev/artifacts/eas/'
const TAR_GZ_FILE = '1.tar.gz'
const EXTRACT_PATH = path.join(__dirname, 'extracted')
const APK_PATH = path.join(EXTRACT_PATH, 'googlePlay', 'release', 'app-googlePlay-release.apk')

app.get('/download-apk', async (req, res) => {
  const { hash } = req.query

  if (!hash) {
    return res.status(400).send('Hash parameter is required.')
  }

  const TAR_GZ_URL = `${BASE_URL}${hash}.tar.gz`

  try {
    // Download the tar.gz file
    const response = await axios({
      method: 'GET',
      url: TAR_GZ_URL,
      responseType: 'stream',
      headers: {
        Authorization: 'Bearer 0DrjBxxi7Qljl1b6C1mDwcuIxSHIDTC0Z7NCsjv9'
      }
    })

    // Create a write stream to save the file
    const writer = fs.createWriteStream(TAR_GZ_FILE)
    response.data.pipe(writer)

    writer.on('finish', async () => {
      try {
        // Extract the tar.gz file
        await fs.ensureDir(EXTRACT_PATH)
        await tar.extract({
          file: TAR_GZ_FILE,
          cwd: EXTRACT_PATH
        })

        // Check if the APK file exists
        if (fs.existsSync(APK_PATH)) {
          res.download(APK_PATH, 'app-googlePlay-release.apk', async err => {
            // Cleanup: Remove the downloaded .tar.gz file
            await fs.unlink(TAR_GZ_FILE)
            if (err) {
              res.status(500).send('Error downloading the APK file.')
            }
          })
        } else {
          res.status(404).send('APK file not found.')
        }
      } catch (extractionError) {
        console.error(extractionError)
        res.status(500).send('Error extracting the tar.gz file.')
      }
    })

    writer.on('error', err => {
      res.status(500).send('Error downloading the tar.gz file.')
    })
  } catch (error) {
    console.error(error)
    res.status(500).send('An error occurred while processing your request.')
  }
})

app.listen(PORT, () => {
  console.log(`Server is running on http://localhost:${PORT}`)
})
