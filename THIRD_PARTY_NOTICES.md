# Image processing attribution

The IS-Net general-use input normalization and mask postprocessing in
`product_images.py` follow the `DisSession` and `BaseSession` implementations
from rembg (https://github.com/danielgatis/rembg), version 2.0.92.

MIT License

Copyright (c) 2020 Daniel Gatis

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.


The model is IS-Net general-use from the DIS project
(https://github.com/xuebinqin/DIS, Apache-2.0 upstream source).
The ONNX weights are downloaded separately from the rembg release URL recorded
in `image_models.py`; weights are not included in this repository.

Other installed dependencies retain their respective upstream licenses.

## Optional BLIP image captions

Source: https://github.com/salesforce/BLIP
Model: https://huggingface.co/Salesforce/blip-image-captioning-base
Pinned revision: `6113b5d47c9c19df3a8ea1f8cb2befc835a60a52`.
Weights are downloaded separately, not distributed in this repository.

Copyright (c) 2022, Salesforce.com, Inc.
All rights reserved.

Redistribution and use in source and binary forms, with or without modification, are permitted provided that the following conditions are met:

* Redistributions of source code must retain the above copyright notice, this list of conditions and the following disclaimer.

* Redistributions in binary form must reproduce the above copyright notice, this list of conditions and the following disclaimer in the documentation and/or other materials provided with the distribution.

* Neither the name of Salesforce.com nor the names of its contributors may be used to endorse or promote products derived from this software without specific prior written permission.

THIS SOFTWARE IS PROVIDED BY THE COPYRIGHT HOLDERS AND CONTRIBUTORS "AS IS" AND ANY EXPRESS OR IMPLIED WARRANTIES, INCLUDING, BUT NOT LIMITED TO, THE IMPLIED WARRANTIES OF MERCHANTABILITY AND FITNESS FOR A PARTICULAR PURPOSE ARE DISCLAIMED. IN NO EVENT SHALL THE COPYRIGHT HOLDER OR CONTRIBUTORS BE LIABLE FOR ANY DIRECT, INDIRECT, INCIDENTAL, SPECIAL, EXEMPLARY, OR CONSEQUENTIAL DAMAGES (INCLUDING, BUT NOT LIMITED TO, PROCUREMENT OF SUBSTITUTE GOODS OR SERVICES; LOSS OF USE, DATA, OR PROFITS; OR BUSINESS INTERRUPTION) HOWEVER CAUSED AND ON ANY THEORY OF LIABILITY, WHETHER IN CONTRACT, STRICT LIABILITY, OR TORT (INCLUDING NEGLIGENCE OR OTHERWISE) ARISING IN ANY WAY OUT OF THE USE OF THIS SOFTWARE, EVEN IF ADVISED OF THE POSSIBILITY OF SUCH DAMAGE.

## Product journey guidance audio

The English, Hindi, Assamese and Telugu progress audio in `static/assets/`
was generated for this noncommercial prototype using Meta AI's Massively
Multilingual Speech models. Checkpoints are licensed CC BY-NC 4.0.
Model cards: https://huggingface.co/facebook/mms-tts-eng,
https://huggingface.co/facebook/mms-tts-hin,
https://huggingface.co/facebook/mms-tts-asm,
https://huggingface.co/facebook/mms-tts-tel.
Paper: https://arxiv.org/abs/2305.13516.

## Hosted spoken-code recognition

The Vercel build downloads ONNX recognition exports from
https://huggingface.co/parismitaglobalsolutions/indicconformer-sherpa-onnx
at revision `9721eb71eea141fae0982cfcdb9dd2e3d4953c4a`. The regional exports
are based on AI4Bharat IndicConformer. The English export uses NVIDIA NeMo
FastConformer. See the pinned model card for upstream license and attribution.
