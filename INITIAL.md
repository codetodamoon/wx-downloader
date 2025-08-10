## FEATURE:

- 基于 playwright 实现一个公众号页面下载为 pdf 文件的 nodejs app
- 输入一个单独的详情页面链接，下载存储为 pdf
- 输入一个目录页面，遍历目录页，把每个页面都存为一个 pdf

## EXAMPLES:

- 目录页链接实例： https://mp.weixin.qq.com/mp/appmsgalbum?__biz=MzUxODg5NzUwOQ==&action=getalbum&album_id=1893556366493925376&subscene=&scenenote=https%3A%2F%2Fmp.weixin.qq.com%2Fs%3F__biz%3DMzUxODg5NzUwOQ%3D%3D%26mid%3D2247489512%26idx%3D1%26sn%3D885a7b3b15dc1e58659c6ef21658fc34%26click_id%3D2%26key%3Ddaf9bdc5abc4e8d0245da550a8afd6942926ac4576bfb1fca97ed316a670c37079e755cbfa984bf7a2864e6c47e033db90367969432f136726dd37be5707b0a413e0c3f1d99957e89fe5ba48321d7a2870cbc29a2c77161b3caf378ed191aa3cd20e2496691c4a6a2af674e70ce71dcad926f2230600171eface4f5544667ad6%26ascene%3D1%26uin%3DNzk0NzM0MDQw%26devicetype%3DUnifiedPCMac%26version%3Df2640619%26lang%3Dzh_CN%26countrycode%3DCN%26exportkey%3Dn_ChQIAhIQ0YiNJSZL2MlDDbk8BVReURLdAQIE97dBBAEAAAAAAPy%252BKy%252FukZwAAAAOpnltbLcz9gKNyK89dVj0WS2giXmOOtypiZBEu2hejcu4tvlQ2ekFyfDVJbB%252FGOEdXTz2CNppbn7PG3mIM4%252FFty0BZ%252BCO1KW%252FOzqOatuTBfT04rfstV2LerhELGecSlx3mhLK5WDqlGl0rcKQbKyqjaWWEOAZUqXYnyoXuuDPsmbdBFBBN4zJe9Uz8Ze7dw69KqjvF8W11529yHkdTl3a%252FqXdZKCvD51vsKJ6gLUjWLd60xAipI532aXIct91EuIgw8IKSY77%26acctmode%3D0%26pass_ticket%3DeFpQnmSGcLGfHxi6%252B2ryj4zc5tH6SpQdY2pOrfAe7wyH13wqiTjK5c6lFIuTRKWi%26wx_header%3D0%26fasttmpl_type%3D0%26fasttmpl_fullversion%3D7855754-zh_CN-html%26from_xworker%3D1&nolastread=1&sessionid=#wechat_redirect

- 详情示例： https://mp.weixin.qq.com/s?__biz=MzUxODg5NzUwOQ==&mid=2247488675&idx=1&sn=c791268786feb198517cf91e2eaf0ca0&chksm=f980bea9cef737bf8d754cb3a749525122486ad0703cfa353a952c9c42c7bc34db4fdf686b31&scene=178&cur_album_id=1893556366493925376&search_click_id=#rd

## DOCUMENTATION:

playwright 文档: https://github.com/microsoft/playwright

## OTHER CONSIDERATIONS:

- Include a .env.example, README with instructions for setup including how to configure Gmail and Brave.
- Include the project structure in the README.
- Virtual environment has already been set up with the necessary dependencies.
- Use python_dotenv and load_env() for environment variables
