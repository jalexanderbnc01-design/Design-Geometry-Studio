import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import {
  Region,
  RegionPoint,
  SeamPair,
  ArtworkLayerItem,
  EngineInfo,
  WorkspaceId,
  SurfaceId,
  SurfaceData,
  ViewportMode,
  ViewportLayoutMode,
  TemplateProcessingSettings,
  GeometrySettings,
  VectorTraceSettings,
  PatternSettings,
  AiDesignSettings,
  Studio3DSettings,
  SewingSettings,
  SimulationSettings,
  ProductionSettings,
  HistoryEntry
} from '../types/dgs';
import { INITIAL_ENGINES } from '../engines/EngineManager';
import { loadAutosave, saveAutosave, saveNamedProject, listSavedProjects, loadNamedProject, SavedProjectMeta } from '../services/storageService';
import { processTemplateImage } from '../utilities/imageProcessing';
import { sampleSvgTextToRegions } from '../utilities/geometryMath';

const DEFAULT_TEMPLATE =
  'data:image/webp;base64,UklGRjTAAQBXRUJQVlA4WAoAAAAwAAAA/wcA4AUASUNDUMgBAAAAAAHIAAAAAAQwAABtbnRyUkdCIFhZWiAH4AABAAEAAAAAAABhY3NwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAQAA9tYAAQAAAADTLQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAlkZXNjAAAA8AAAACRyWFlaAAABFAAAABRnWFlaAAABKAAAABRiWFlaAAABPAAAABR3dHB0AAABUAAAABRyVFJDAAABZAAAAChnVFJDAAABZAAAAChiVFJDAAABZAAAAChjcHJ0AAABjAAAADxtbHVjAAAAAAAAAAEAAAAMZW5VUwAAAAgAAAAcAHMAUgBHAEJYWVogAAAAAAAAb6IAADj1AAADkFhZWiAAAAAAAABimQAAt4UAABjaWFlaIAAAAAAAACSgAAAPhAAAts9YWVogAAAAAAAA9tYAAQAAAADTLXBhcmEAAAAAAAQAAAACZmYAAPKnAAANWQAAE9AAAApbAAAAAAAAAABtbHVjAAAAAAAAAAEAAAAMZW5VUwAAACAAAAAcAEcAbwBvAGcAbABlACAASQBuAGMALgAgADIAMAAxADZBTFBIsrkAAAH/JyRI8P94a0Sk7kmM2zZyZMv9Vz3h9tI/IibAdiqgJUCkJLYiER2MRK87EVoyceog/XMyFzsZ6gAMtRGJZkS0JKQdAClZXCftDQmQ/gy9boxt3ZnitGf+3A3nohWD10Mv2wdsW6Nta+9+2vvDtm3ZEu3/rpvu7m4pKTERW7FFVGzs7hoVFWxKRUBKUhG7ux3H1jHGGLu7ndGx5f7j+bzzzMh13O7neV3354no/wTYuYBJkSNpmSP2F3zdI5b6c5cZ/H1j7vq8e2fdWUwWeQwmXwx0Tg+PcKijJu+dxejdrXXMpG0j5OqFNp/uKqL/E2CP///VSrvPuUFJI0hLKDgDc7buSIeNhQ02Ns7C3kRFjKmIAga22K2zN2t2YE3RKQYGiq1IfP8A5X7Ouedz7tWfv0dE/yfAH7Zty5xm27dfI/GEBEiAJGjwYiEUEqRAcCnu7u5epAQoLsWtAhVK8eJa3INLcSlQIAEChISQZGb2Py6Zydh9Ze6wLBH9n4BZ7//e/73/e//3/u/93/u/93/v/97/vf97//f+/79cPy2rVat2yx7DJy/4afOB87dffMx66P3jKyd3ry1akDimb4cmjRtnf+TNkocBgCAIGo1Go9Vqdcrdc5eu2Wbg5KUb/r76PDWrm9TnVw6uX/xt/9Y1SuVy1ynX1NTU0NDQUCgUgiAIo//i06xeCCgUUat17zEzV244cFLpqXOXb9x59CwuISnVlBWIKS3pbfyzR3duXDp36qTS/RtWTB/dq0XN8ALZBNiiRMDiGu/chctVrdeq26Bvpk1XOGvJmk17T1y++yLRkHVF4bsnmZeO79uUljgj7iunjR/cvXX9quUK5/IWYEelDZYWPLIF5S38RXhU9Tr15Ot3GByzdN3+i/8mZ8Xw7v75/WsTJw+KCPrKAL5BrSoVXOwsjDjQ+lIMCwsarU7v5u7u4SkfHNlm1KJtF18ZsxooeHJm09yY9vUcjL9sZGhooFYpFRxIs2TECnX2P4fHLNh5+mvPXrh87ebtu1mPnuTkvvmQV/C9V0Heh7e5OU8fZf2XefPa5QtnT3/tngUx7es5qICo0hlLqsxsXbx86vHBrSMio2PG/R4/s7QJ8xYvX7dl96HjZzNu3X/y6mPh9z1FH189zbqVcfb4oT1b1qUtnpcws7TxU8eNGBgV0SaYr1/dy9XWTAVklvLgcypjc5tyzu5eVWrUadDUL6h5i9K27BA5aMxvc5JXb9l/4nLmkzcF33cUvnt698qpg9vXps6dOnZIr06tWpS2ebBf0wZ1alTxcnextzE3VnEgG6VMAuQUCqVKbWBoZGxsUsbUzLzUVuWrN2nRdVDszOT0vaeuP37/rd/7x9dO7Vm/OH5sdJewxlVdLM1LbWZaxsTE2MjQQK1SKhUcyGdJl+iNbD1rNAnr1Ddm8pzU9XuOnb9Q2ktXb9y6c+9B9rMXr95++Fz4LVDh5w9vX7149vjBvTu3rmdculDa83/vWpcya1JMn05hTWp42hmBzlTKh25o6eBZtW7T4Dadew8ePTl+7n+7MLdk+bpt+w6funDt3tM/PlbwIRUf3zy9e+38qUN7t65bXpy7MP2/jZ80anCvzm2Cmv5cxcPewgB0xTIG6NqGZjaO7j4BoTXqNmzWOrr9f9mh55DxM+blLtuw5+j5W0//4gnePblx7vDOtUtyUhPGDereof1/Gd2qWYOIGiEBPm6O1maG2gLI5Rv+bYWmlraOnr6BkbGJqbmF5X9r71e7RbdhU9IK1uz59cbLL6zpy6ubp/euLZo3dXj3VhH+jpb/rYWZqYmxoYG+ro62loZCYIJyFZVZz9anepOYvmMSFxSt23Pywn956cr1W/cePnnx+s+/Pn7F19ePf/356vmTh3dvXb9y6cJ/eXr/htKFM8f269i0RhU7PYHxyo/8uzrmjj5hkc1jeg4el5Cy6O9nL166ZsueQ6cu3njw4t1XpHx99+LB9QunDu3Zsnrp4uxFfz8lYezgHu2b1Q31cTTXERi2vMq/qm1oYe/mU7VanYZR7UuRUto+qkGdalV9XO0tDLUENi8b87cV/ZDSX0Ng/nI0QnekdBf+57//+e9//vuf//7nP/U1nb/g5GsXGZqPo10Aot/i5F17DmDCexmaFs9x8qKFepqG93HyoJHcRfKl9ZPbRtS94GpT5xpObkTwNhfqRrSdvP5ScqaUITU5MeG1+MWZ1UNqBgpQWOCYq03YeZxcCOdtjhWAQiGw5pDVZ168FickJqcaMmOM755cP7lni3jD4pEtKwTCwq43gSdxciqQ51EeWKHlyMUbtoj3nLz+5J0xU+Pd7SN/zB87TDy4Y72I/N7IeNcb70M4OeTNCyn2zh9Rr+PgYeKx8/84cvtd5kDy9b8WDIuqFvqfgZ6OFgaawnfN37jswckeFw7pq5Um1k6eVWsWrx00cM62jPe6L5MhLSX5w3vJ50dWDK2bTwt76HmYt7HdgpMttrzNcU9haVzpGjh00ZHHr0t8+/7j54IinY7pY9yDqyf37ZBcP3tws/JBGthb/sZsLU7WmHFZX6+wq9V6cPy6HSXuO375ztMPRbqQT08u7Fkze+wo8Yg+LWuUCfGAXedvDJbhZJk+91VKIycfPrxvzK/FR8cv33Mu65MO4dvto2undK9VUTLii0LBAR4CHCZ/o1mEk0INvuzrOSMrR48qteuW6Bc5Je3of4WyqOLrl88fP7z/f767sC6pTx1rQQXkb4R8nOQL/BqmbcPI6Zsz3n0o8eOnz/kFReT7eP7Y3h3/zy2F0/u3qGouqJpVjsmHBdQ0a65F2ilvCpTSqlpI78lLdu4t8eCpK59odjnIUV9Qaelp2rRWRQf1/+4RdBK9AosNzG7egsOOs3X/L8NWdbV//Epp7ORznWbJgqpLz7F7t65drP+Fww7F/IZD9tAsbPyrdxw6Y75M4ckSl6s1uhJm3rgjwnw934wlhw/ECRYHj584AAYAmEYzKzjcghI5pQIA3tsU++0md3uyedqjKFUia5gepvS0j4cBaAQg72+AVqe72Uvw0IY07P12swaNjOnnnisEQWhzVNhuWO1Lf434DOFankLj3mA4lKWZoPL6nSDGONNQAQC2w/dvrmcE71SKmn7Nlu6BsgXdawRUDxeAbIX0Etnj0WiyV5Yw1a5DHBK9eEQxbd7fUObeycNJE6Pul416vWrEmxkhV4agTfx/BBwVtjuEnQwUghdpPIsdOWPffmpO/0QeINl11cf/JDHl7s2NmzLFcMbOnhNPhMA7CLw9cdb1NdyBmIKfFh68VB8VVh2bOaokgEKvEV4aY2oNmuQFoFq4W9Yt/jd88pWrqJuzdsKy3UF51+tOrstW5NHy0mfLBO/UYNPOXm8A3fH/MDwqbI+odr2mELzE8Nn6ScM616TmTGX63KbYADB8HOv1gOd53vpqO1AOHAHvlAnRYDQribs8KcJQqeDh2Nzbxtbo8LQFgPAE9OyIhHPL/t2G4A1X9mwMybJFSD516daRry4Vh+/mvnl3BtwJAc4eLHKsrN8OYOrWTq8BHP0P4aiwvX/Q3SZC8Bb7gsMBLuURwuQPYOhDMTM0xNZ5DABQ9nITgJajuHe2GxoA/PYH93hUXQOwLbb8w6oI+EVU8x16d8LraPg+xYr5gmZx3SxbcDePIAhN40OBNT/mPZLvTkXgz39D95QT9dvrfb47Oif8H5tneF1oIwT/4i0kVVRkCUI8GiwJ9tFU9Qk4RUzg82LmJ+MtPDcNsHxnnNQNlPHjuPie7YzA3h3lL4UjcKuo+Qf06YSX5eD1NPeumQPr/34o65bHpQGEnWiEwF3N8l4s88eTqtUuxfusLee3zwtR69D5WOzm5/b/kafTub6er5Hwd4k5W4U+Fp/otctA9al6mpiaK4pBrcNL9izz9nwHHS+PiT0Xxb1s0zsN2Lmq4JkJuno3RV2SNEM74Wkw8j8N3D596pTx/bJueV4TANo9nvjnpoA8B8u5zdr/05AxmiZ53Lt5wa8SmgUFfnnH4D/+SWLOV6OPyQF69VaAoSBj77mN6zbt271yx58ro+r5tAKThoNCwpxhbMnGW4B1MdoGZ/8+f03UJ9ltUic89kaFp5q5x729vymQdcuP4SJN1Tq188CtlA+0BbJB8ahjB66PFP5PA5fwFnHjkgo37Vq/YvXWLRe+goHrSa92Ahg+TTAwUKsNLKsE9Zq4eOfF53nP72W9efvwXnbqm6t7V03qVa+Yn96tXFwjAJogTZlCGA1UiYX213cf/8iZdYtWEFnWq3CNTmOX77mWkPrszr03bx/cefLp9cWdRTMGtgqx1tHW1tGZ9hEM0IpcLxuh4WMsaNqnUGSTXhMW//n35efxr84d3rnj0PkTO39bPG1kr5bVKkRUiKwYEVExMqJ0sQLBOXzdhUyePJzkMR7BzSdHnvxFS5WPrFQh4svILyMqVG7affiURWv/Onr+yM4dB4/t3b7n+JFNSyf3a1m1aDbhn47/gAbfF9RaZ6MCBZ9RDRQG9pnZ3R2A4B1cMqp+2z6jv5s+8ZtJM2LGT5i2ZOmSRd8vmDt75tjBA4eOGTZw8KjRAzo1rVmhWB4fDVNZ8BUlXxcwFcEzV5Hy1b/u0G/U6CEDh4wZPmjQ6Olz5s5fsHDJ0qUzJo6fPGPy+AnTvhvXv33DKqXy+mpgtcRcqE4gu03UWqBQgULOqhgZ6u6fu0CJ8KiaDerXiq7ToE50rUZdBo37buGPf+46uHVZ2dpNK5au2LyhKGV8r1Y1PExYxqxPKPk0i2UYuoY37zF6Tv76LauWLt+4flnZ5gN7Nv68eMY3g7t/XTu6doM60bXqNaxVuXzJQsEBngJsmJiLNQjEzaHWPAFKlhS0Or2bu6eXt5eBgYGhgYGBdVBU36k5m049fPfoxs1nb25fv//u6enNOVP6NPU3YQcT36Pk/UR2YOjdoMfErA0nH759eP3W81e3rz949+zs1sXTB7UOszUwMDA0NDDw8vby9HDT67QC7CseYBaxHjVHl1UaetRuN2Bq1upfTuzfvuvI4Z3bD5w+tmN59uyxfaLrhASFVAsNDg4LD/bzcrGzMNJVYGzEW5S8HQ4yHUNzW2dPv6BqYcHBodVCgoJrtuk1ekZG2dYjZ37ZseOXo3u27z1+eH3ejCExdb1NBHIBEfSIVmcNGcA/qDBw8K/TstvQ+OS0mYkz0+YmTk/Jy8/OTJ+XOnfm2MEDh44ZOnDQyNEDu7auH+Ztb6SBqD5vUPKmD6IUBrZeIZEtY/uNGjV44JAxwwYOGjl9TvK89MzsvPy0GYlz0mYnzkhNnTq8R+vIqs7GCoF+QJhcpNUpQRUO++1H659U6JrZewRUi2zatk3zqBZtW0Y1b9tnZPychYvLN+5YW1q8fG1Z8ZK1a/Lnju3VqqaniQI/sa9Q8jIWPwojt2pR3UfNyl21rqx46dqVJSWrtm9ZUbhw7pTRA9o3j2rRtmVUVOu2UfWqB3o6mOtrCKooMZdrUQjO0ipHJap2/sfvH9XQ0tbVNzQ2MTM1MTE1MzUxtQtt2XfKonXH7ry6d/nKw2fXf7/18vGvG7PjezcNMINLq+coed4KLoY+DXtOzFx77N6rO5evPn5y9fLt1/dPbs5LHNimmoOpiamZqYmJqZmpsaG+ro6WhqAiE3OlNokW0sqf3XyX+m61ogclZK87fPbQnn0nTu7bc+j8r7tX5swe26tNzUD/gKCq/v5VgwN83BxtzI10FFBo8AQlTxpgQdvQzNrBzds/qKq/f2BQgH9A9ZY9R83IKt958vyRPfuO/3pgz8Gzxzflzxjaoa63ifDjiIifaCXg4dN4GfFPGjj4R7TqMWLavIXJs+amz5s9e15BUf6ihWlJsxJG9u8zYPjAvv2GDO8b2yIy1NvOSOMHrvpDlDys/gOnMLT1DI6I6th7+NB+fQYMH9i379ApM5PS0rNyC4vS58xKTU+aNTd9QeKoXm3rVXUyEn5kp37EA5DqvmoUfoGWSbLmH1Tomjt4Va1Rv0VMTJtWbTu0a9U6ZsCYKXPS88rWbl1RuLh0VeniwuUrcmeN7tGihpeZxg+T/z2U3PP/YVIYu1WL6jZielb5yuL84pVLFxeUb1lftnjh3GnjBndq3apth3atWrePadWwVpC3o4W+hvBDnUhLRh0aPaDUcNWo5iVg/aMa2rr6RiZmltZWlpZW1paWlvZhrfpPyVz9y/Vnt89fuP3g9/NXHt07sWFRfO+m/uY/Kq63UXLb9UfFuEqjHhMWrj5y+/G185fu3734281nt45tyEkY2Lams6WlpbWVpaWVtaW5iZGBrram8KNPzLV6NBpEKUMe4bs0cK0ZPXh63sbjF4///MuZc7/8fOzy+f1rcmeP6dWqehVvHz9fH58qflU8XOytTA11FKqY1Q2U3LBSxRTaBqaWds7uPn6+Pj6+fj7eVcKiuo+amb1yz5nLJ34+ePq3QweOXTq1pWDW8I51vYwEgEKiDKE+8xr/pL5DQN3WPUcmLsyel5SSuTA5Kb2opCAnI23ujPhhveP6DOoX12vA4F4doiJCvOyNNVQf/asouaqv+igMbTyC6jRr33PwwF5xfQb1jes1ZPL0OanpixaXlGQkJ6VnpSalLcqcOaZ3u3pVnQwFyGIin057dbmRf1Cha+7oHVy7cZvYzu3bxXTuGB3decj4aXMW5Jas2rgsL6egvDA7d0nZohkjuzev4WmuqWooLqPkskLVUJi4hTfrMixh4dJl+dmLy4tyckvXr1qStzApYcKwbu2jO3TuEN0+NrZtkzohVZwt9RUChiFheIhOnRWqUe3LLOYf1dTRMzQxt7J1sLeztXOws7Vzqt6635SMlfsvPbpx9szVOxdOX7hz6+jazMm9mwVaECfgRCDexLdh9wnpq365dvfi6fO3r589c+3R1V/WLEoYFF3b1c7WzsHO1tbewdbKwtRIX0dTIaCamBsNaMR1pFNLQTWuc4URfZd6brWiB09fvPnU1TOHj56/dOzwqeuXD61fPHt0j+ZhHu4eXl7u7p7eHi4ONhYmBtoKtqXQ1jc2t3Zw8fDydHf39PJw9whq2m3kzJzVBy7cOH346PmLxw6funJme/GcER0jPAwE5BNzsyGNIJRMzyO5o39Szz4gsm3vMbOyCzLnL8jNXTAvq6y8OC8jbXbCT4O6d+neO65r17i+3ds1qR3kaWeswXAMbdwDazZq06VPr25devbu0aXbgPFTZ6UszC1atix7/vzsxenzMgry5o7v275+kLOhwBYx0TSHSqusOah/UtfcySckoll0tx6xHWO7d+3YsfvwiYlJC3IKl60uycrIWZKbkVVYujBheLfm1T3NNdiEwtS9WpPOQ6YsKClZlJFTmpeRWbhqeXFuelLipFFxnTp26dG5Y2z37jFRkWG+zpZ6AuvEhO0GKqUouKx/UlPHwNjcys7RxcXJydnV2cnJrVa7/pPTy/f8du/qqRMXbpw7cfratcOrMybGNatqqYE3halfo+4T5i8/cPnm2RNnblw6efL3exf3r8xKGBwT4enk5Ozq7OTk4uJkZ21uYqCrqRCYKya4eCJ9mymoyJHXeYfvUselVvuhMwu2nr558fiJ36/+evzsretHNxUmjeneNMjF2dnV1dnZxc3FwdbSzEhfWwMpCi09I1NLGwdnNxdnZxdXZ2eXgEZdRszMW3/o6u3fjp+6cuXUsfM3z+8qnTu8Y4SHvsCkibndhEjwWyGN7jfl6P5JPfuAyHZ9xs3NLc1ZmFlQmLkwZ/nKJfkZqbOmjh/Q5SFKHnbuO3bKzJSFeSUrVuRmZOQXZy3MLl2cNKF/TIMgRwOBkYMi6CGNThlyff+kjrmzb7V6LTrG9emBk+59ese2qh/u52KpJzB7UJiepdFRQWLwty+j5LLAA4ICTtJoESgm/6+l6aBYSCN/lanBLVLypv6vpdmfSLnLk6kKjQR1VkCi5+qtcig0RMpwESUXpQzRFNJTnRrd5m+OoOQIf/OfL52MCfRNR3Vqcoe/2YaS7fzNPX86GRTSZ5eWlGE5SpZLGVT76BMjSBlyUJIrZYC29GmqSt3lb5JQksTf3KdUAHke11Khou7zN5NQMom/eRBEqHrZ1Cm3lDQMRskQSYP1aurMFCQNXVHSTdIAvxHnSzwsPk/7JqAFSlpyAXM/w2JsPm3uNlalWjykZeY3AXVQEsEFpNLyKIRSze7R5oieKtXyEX8TgJIA/uZxKKWMTtDmoCBtcESJo7QBjtJmocTBCCVGEofZtPGWOChQoiFxqEAbQaVu/YS/EVAi8DdPmpMKSPNWtWrzVH3A0xa0ek2ZfuqxIilj8GMsA8pwtGr7TH3As7aqFVdEl93Ein6hPuBFtIq1gy7hoMtIk1tKQwa0oQuvy/iSLreU/gUZPFke1vpRVq0HVFlmSawOr9QHvOqgYlksocpEIHZHdQIdVSyYSJS8ET/OismjSWbjH2c1yqTJIcV3EF8w8lUCoThEkz+B2p3/4HCeY+QFh/NHZ1UL/iRJ0bTvIa5h5LoUYmoRRfJdvoc4iZGTUgjnfJLA9xC7MLJbCgEkeUiwPzmclRhZxeH8qYJlUSSCXt3ekfJ1ER+Qh5E8PmDRV1LedVO9OlLE8LuIJIwkSyIMKALfRUzEyERJBBBk0/cRAzEyUBqxkR6tCdbjPYcTi5FOHM77HipYK3o0IljPDxxOU4w04XA+9FTBGpEjy+f7iHCMhEsjfO5TI9n8+wgvjHhKI8yTqTEWCB73kcOxxYgth/MxTgWDscTIG0Kx3p/VB3zurYoNyaPFjboU66NOoI8qVvcGLfbBj7dgLy126T6+5cst5X/Dxy5SFIwjWd8v6gO+9FXJxhVQ4qMNyfp/Ux/wrb9KZvOREh/gR1zwgRJXf8yVQYmWP+ZqQQk1zQYq1QcoB6pmakLkA80HqRMYpJrBZzqs/lHXKjqE/qgrhA51v5+w+YSQTzbSibpkuFdZJ7KYD7B6gZAXVnzAYohUvkeFRFNdSEUxH2B5ByF3LPmA4gqEmCZS4Vf4fsL8IkIumksn4Fci5A0khKaOjp4p12R6DCHHTLkmUz0dHW0VYmAeDa7UFAenUCqVKpXawNDQyMjIWIOmZcv7NArpNXbSlJlLUtfvOnzl1buPnz5+EOCHcq7JZA9C9ppwTeUf3n+HHz5+ePfm4sFtq4vzFsxInDKyZWSIh62J/j+op6enp6ujVqmUSqVCwYmi5hUa7OQwzFw8vGs1+MUvMDAouJSt+4yKmzJq/NSElC0HT5w5eODI/n17S7993bLlaYsTJgztGh7W7JfgX2p72xoCviPfZLQBIRuM+CZH4d/XtfYJqdusXsNWHXoMm5qSU7qsaPnGHf/g7v379p48um9jway4SWNi42L7hweXNjDQn29Yu5Knqx0Gt5MG2wBz0qI/5ixeuT599YKp48aWdsyowd07tArmGzesW9OtrKmaAy3JORmUIaTMgPf6XrUMLV1CatSpWz+wZYfuA0aNGVva2N9nr0xfvypl7h9/rMGAbST4HIOS4VPR3dXZyb6sqZoDieSc9HMQkqvPN1URjX9fbWJj7+js4l7xp0yUmM8UeGOKwV0D6eWcdFMRkqbLNzUl42uvumKYvqHAa8Bs89f3BtoJCEnQ5prymxA0fQUGvKbACZQTHb430BqDkLFaXFNaLEHln6GcoEAAyjPj7w00BiBkgAbXNG0QQfCMwwigAGCa5oAE+6oqylI+QOiCkC4CH1iqVFFGTqboVhsMIMAblP6JUtSwTFVZygnEIiSWE1iqqvSZT1HIUpQ39KWirPORosEl6i06b6DIdiNKKn08yiZbKZqSp94i+iRFNlvtMXj6amJUTreSotmp6i1a3KTIaHo7jJrk3aqAETVSLUUpE9Vb1H1MEbQbglHhOnWzTDCGtAMpLuml3sL3GUnhvxsimMyjbiggmie1laSVrdRbmDwiqUF6eQQYRVz+AIyfdleWpO2R6i2EByQZpfpgDPlC2/kqGNXnc5J0LEgNDcyrhxFwmratCgzfuSDJV9zU0cSOwtDYQNsmwJzbVZoemKuj8T6GIawj7VM0ykUTaXqoo46Gu4Qy7CNlLy0xtM8JND8Q1NHAcTcMs1eU5QBm29WShA5f8fG1gyQhMh1DeEHZAZRzNSUJbd7h410bSYJZDsoeyhqjvNaQJES9xMeLKEkC5CowIikDTKengiShwQN8PGggTTjTG0Mg7AXKzDxpQp2b+LhRh3fSJipkM8oruuajbPSTJoRfwsfFaryTNVGW21Cy6KqNodhkJk2oehofv1blnH73I8ri2E8Y1cgqrIJRu9RQmlDlCD6OVOGcjtQjSh0biRHwjaqr5TGGD9YkSsE7ue/Dxz43zulwL6Kg1QgMt0tU/WaIMa6dQLQV7+SwDR/bHDinbcOpCptqhKA7k6poQDSd14SqaryT1Tp8rLPknPKmUFUp2RNBGErUp0iMqiX2VLW6zTkZl+Oj3JhzmrSYKm5OHYw+H2k65YURPk+guscFcPT6R+PienSMbteqZYf2bVs3r1enZvWw0ODg4CAfLzcXJ3dPdxcHWyMDHW1NBYZ0i/BRpAMiDW0dfUMrexc3Ty8nFzcPn6Dg4OCQsOo16kQ0b9U2ukPLVm2jO3bvGdfrH/XGxsgtVMGsYAyf4zRtUGL0TSOr10Zw3Or79wcMGz5hRtq8rOwZ0xITZ5YUFxXmzZ83b2H64qWr1m0qLigqKtm8b++eHVtXrlhWVlpc9D0XZqWlzJ6RvCBlzvT4gf3iunXtHN22bfOGEXXCwxpE1qoR7GBjYWpkrP0jpsjBR47iR0zD2MjU3MY+OLxW3Qa1qtWKaNCsbdt2nbp2jes7cNz0OcnzF8yYnZKaVVj0XZcsXbZi5cbtu/fs21NaVLS4ZNOGVcsKMxbOm5+aV1BUVDpzekJC4sKsBWmzJ40YNrBf37/9+yBsdNxBVvQiDM01NK0HzH3tyRqaAY4Twt9XaGho6eobGBrpGxgYGpmbm1tYmFtYWlnbOTg6uzg6Ojm7uHt6enp9194BYfXadezVr3N05269J8yem5SclDAzOTVn2YZNe7evW7915/5bd+49uP/7jdu3bt26cf17vnTm2MF9u349emjvztzMtJTZSQmTRo7o36NLTMtu3Tu1a17H29PZwd7RQkkeYRE+Fgmqr0U553LOHl5Vm4d37NatRfsu3foNGzkuIXl2UlpGzs49vxz99cDen4+dunj9e75x69at2zcv379/7/bt4zu3bly7ad+WDeV5qamzEmckJ82dndi7R5fozgN6dWzfKDygitd37Onl6enp4eLs5Ojo4uzoYGdtZWlpbmFhbm5uZGhgoG9kaKCvp62hoRD+/u6h2Kj9C1lO5zGElSS9j0I5rUXW1GlQUZE1TRy9Q6pXCwgLr9u4b/+hw0b2GTx8bPycjPzylUuKyldtP3/tZubdqzdu338o4EfZ2U+fPsz8N+Ni1v1b13/ftm5FWeHSsuV+DK18SXlRWfm6DZeu3rqXdSHjRuaDJ0+fZD9+KOAHmTcu/5f57/UL29csLyopL89flDRl7MjB/UYOGzqwb+vI6mH+odXDfJxNtAUVfBM4vC+SBWeVGP3+ouiZNYbpCYHshUPZkxhzhpY2rh4uzm4VKv3i37xlm4ZNm7dpF9vznhNDu98ztn2bFk0btGnV3J+vVNHNxcndtZylsQJ0gnldsGF+g65tfhgWzyjKBszRGXSVxfIQGj8vMLTzAjIXxWFDg7CAUxjCY4p2oTx2outUN2xoyyJk9MOGQJj6Hco2iuphKN4JdF9tgQ09WYS0oawCck0xalMEmEFXCLsRhA0rycAFLWQsGMMsZo3AEAh6jrJoMGVG2PCWDJyzRkb2FGbhsR3lBT3xKNusKROwESQZ2O+HjAx2UWY3Sho93hiGuw2ZRU1o6F1kalHISJrBLIyPNcaoQk6BF0bMal1m0RAavjdYWlEXZMxewCyU40di+Hyl5rwjxsT+Gsyi5i/IqHeJpaVORMb4hcwCQsdgOJ6hZpQaY1JLgVkE7URG8z0sbXoaMoZnsItmsy0QtCdS0wcQ7bNrsosaO5DRK5eGtK/o+JpGQ98sZAzIQoeCMKdkHwRhADFvO2JUzzFlFxEbkTF6Cg3TP6Hj03QaakGjXwE47toSBtMbYHR5S8tRN4zaSQK7aLQOGdN60TDhL3T8NZ6GqtCIKwXHg6qU/d4aw+MXWtYoMAZOYhidNiMjLZqGIX+i48/B+Ou1HRx3IilrkYyhsZyWlYB5LpJhDN2LjKz6NPR8hY5XPfHX9xg4LjanzOA0hrCUlDedUY4KlJvcBsfw7dAIoSHmOTqet8df73Pg+LkNZXDSCqP7n5Q8ssQIOUKa4w1wjNkCjao0RD1Gx+Nm+Ot1ERwlHUhbNgHD/CElWYC5fQppXqfBMW4D/iIeoONBBP563ADHnD6k1XiKIdyjZBvKJ13SQveCY8IK/IXcRcedYPx1vg6OCaNIgzyULZTUwdD7KJBefy04Bqbhz+smOm564q/eCXD0n0rbAy+MmpQAZpv9tLUpBMfIZPzZXUPHVTv81T4Njo6ptPX+A0Mg5AXK6jDa+mWCY9wc/Bn/jo7fjfAXfh4cnRbTZrEf5TUdk1B269A2OQUc8Qn4U1xAx3kF/sKugKNBEW0GB1UYM+nwxHDcQ1zKHHAkMgDhPDwEIhYhI/Q+ODyJU6WGYXiRUeiOMWCeJm2L4sGROlMykKsJjAZvmQbXazyG+zcqTtphTIsWaC8YDI5F0yQDhbrAqPWOaUDABAyb41QMVCBozWlKXFEkOIrHSAbWWACjxnu20XSTM4LmCCp6AmKVNSHU+YNj5QjJwEZbYAQyDrt1jRGE3kS8bIURmWdEnSc4VvSTCgRudQSGG+OA35piRL+m4YAzRv2ZAtso7SUZ2O4KDDPWMao3hvNeGpZzGNMGMo6lXaUCATs8gGHMOn7eiqEoIaEwCTAPuDKONZ2lAt6L7YGhwzrgLwwh5xsFue1QDgqMY2N7qYBXnhMwNJnHQSeMTq8puGeG0XI76zgaKxXwyHMFhgCPJVrUjVuFYXyHgjuAebcX67jcXSrgluPBcaw3p84iH0O4SUE6SoXAOm4jQyuPinPoOEeEa7Y3x7HLiTooMsZYRUENDJevzON+Z2Dol1BxEB0HiXBf6sdvuG50Jy+jE0YIBYA5ezXzeNIRGMbLqNiEjk1EeCzz5zccCzzIC9mCIRDwDmWfNXk6Zeh42BoYpsupKEFHKRFuSzgO25wA8lRHUN6KXyyG5s8K8kxWeoDjSigwzFdRsQAdC4lwLQrgN6wWViOPO1wWY7L4uWOEbKTPZqkrOK4HAsNyDRXT0JFIhEthEL9hnhZB35QeGO6iV+SCMbafQL73RnTc8wWG6bJAIoajYyQRjos4DrPcVuRByBQM5wqxO2aNMaMhfUGbncHx2AcYxqUBRHRHR08i7NM5DtPizvTxcQoEi1/EbqASwTQ3kr6QpfbgeO0BDNNifyJaoqM1GSH8hlFuD/oqL/VC0Bwqdl0AMbzMnb56+VbgeB8MDLMiKmqjI4IIu/mh/IZechx9Zot9EYTuIvc8BKNxsjZ9LRebo8MHGBaFfkT4osOfCNv5YfyG5the9MFEf4wWz8VtjyNG2wRBBUg2RocnMJw2BxBhiw57KnIi+A3oRYGYBA7BYbd2SwZEjbI4FaD9NH102ALDbQcVuujQJ8ImL5LjiKKAz0UVAiRrtYI5GFonHFSArpN00GHGAAR0CFTkcl5wEGVOgTbLaYWhvVdQAeNGaaJDUzKwuD7ntelnjJY52uyWEUbPXFWgVz8BHQIytrG1woacV/s/MQxvabPrgPkwVCXoy3HYLvZhadbzanFekI8B17XZCpQvAudlV8DW0riv99YYy7XZTxhhb2VVrJK5r02jMCppMw5jeTL3levN1NLq8F6uRzBAi70FzMMC72Wfz9bmRfBecFKJ8UZ7jcAwO8l9ee3wZ2k2xU14jt4cCY7VxxiuvcpjdN7Mf+2UTeg5TEWCX0djlNde9hiz2vJfO/yY2pIojiNitCEJfpmGYa+1jlggKJIi+K+tbG0pz9F6gjEJGs4zQrA4rK0GKhFs80JVgz48h+cGXyo+YeMzFdbFzTiOoN9NSeC8oBaCMlpbdQDEuqlmKoHWeJ7DtdiLisfYeEyFZXp9jsNvtgUJVJODEKCDlnoegNE8XqES6M/rw3E453tScQEbF6mwSI3kOBql2pAAxjbHCHimnXbYIyiGTBRUQqP8OB7qZ2z8zEPVWGdPgx7L1AjltmunREDU3dBINTAp6sxDrcXGWjKSeQ6fPU40cDlljACJWqlgJob+ASPVwCy/DcfhUkBGPjbyqTBPqsdxVDrkSgPYa4Ixs0AbPQ3DsNkhqIbmGZEch/cmXyqSsDGHCqvCKI7DfgsV0ntjhD7VRhkcxsKFKoJVZijH4bPdj4qx2BhDhfXSFhxHmY1uRAh9jcFlaKPLgPnGSUWwzfPloeKwEUdGGc+hXEUF+IABl7VRCobivaAi2pe48RzbfKloiY2WZCxryXFAGhkeuWMkayN3jPqnVAWnZbY8xxYyqmOjhqRi/EwMd20EmFujVAXXjRYch3O+JxVu2PCkwjy5Pg8GpzFACz1BOSGoim5rDHkoC2xYkjEnkgs7b4rxVPsMwnA5pzosUUi+LNiADjP5MxxjkPZxxhi1VHUoFeQSLFKg8cGCmXSIw3DWPjYYabVkWFKxYc1M6iZg2GidA6YIOotqcGE+2/1YmvWSKGR8dGMmNdOdEUwPapt+CgS/cl8uzHubhMCLmZRd6Iug6K9t2gBiVKKe/IrNUmi892Ym3OgWCNBGy+T4YbQZL/Bh26UDb5zhUYMM8GsXDsH/hXbZaoegNX4gH+a5yZelWRc0QcYTD3Sk+tKhyRJjhHJbtctcQDRc6c2HORZ4szSL5Ahk3PdGR2IkHYz3miPAXK1SOAPDZKsGJ7aYrSXVQcYNP3TMm0wH2FEOI75QmzwOxAjbLKiOIfIJVmnQuBaEjt+nEyIxDiMoW5tcVGJsGq5CtOM6HPLJMH+PjE/mTOBVC3QMmUWIWm8wlBe1yXnAfGurQgwp4jpKfKgwfYyMp2ZkLKiLjBdt0NEpnRDwGgPOa5MFGPp/CCrk0FSew32rPxUmV5BxzYQKm/wGyHjUDh1BOyiR5YuxQJu4YMTtVSVGTeA6dgRQYXQCGaeMyShsiIz7HdBR9wAlem7BcNEmgHmkqioxYyDP4badDMPdyNhnSEZ+fWRcbo8O77OUgAsYoEXuoZwRVMnMLjyH6w4y9NcgY50+GXmRyNgdhQ6H26Q4Y41xT3sMwPDar1KUtUCHFjSct5KhV4iMYj0ycuoiY0tLdJS5T4r5nTEGaA8bjLFjVIoDDdGhAw2rUj8qdOYjI12HCtsF1ZCxPhod3H+kqD8bw0ZrfDbH+CNUpbgDD6MPyDArIEM7ARnTtamwWxCGjOXt0QG0qJmkQjDP0xb7jRDMV4SoFI9C0WGNjRJ/KjRHIWOMJhnzQ5GxtgtT8d5WBcHoT20RqUBovNVNpXjojA7vj8gwLSJDozcy+mhQYZ8egoxtPZhKmRnNERSR2qI5ILYZpalS3NFChy80jEsCqBBikBEjkLEQGmsGMBUY2hYBmmuJlzxGxyGCSnlbQEcoNGw2ViWjPTLak+GUH4yMpYPZyoDJagT+hXbYZIdgNLsjW6n2ARmWa5maS1EQMvLHshWf9RYIthu1QwIgWm20Yyvhb5BhtpKpuRX7I2PBOLai3GaDAAlaoSgew2YLsBW/u8gwXc7U3JdCY9YYtgKb3TDii7TBw0AMv5V6lqBryDAoZWoey6CROJ6x9F2IEfhQG5wzwjjoq2cJuYgMzTym5rrICxmTJuPDlBbWzzGMzmmD04D5Qq1nCT+DDEU2U3Nb5IGMcVPxUZ0WkKNGgNPaYB6GfQ7oWWqfQoaQxdTcc9yQMWI6PG6HEuNcN4z52qACxowVtBvyAxZzXzLgkeOKjISCH7ABArvUgxgtL2FU1AaAmVGJGLrfmWLYD1jH25IB76VuyJhS8gM2kBPWoWhiQAYGaIF7GIqrQEynW/CIvcIGoitwURFNht92b2RMXgaPlBhqXPXGuC++ARgNd1Ij4Cw8ulxkA60+4uJjKzL8d3giY/xyeIydQo2JIzEGic8YY1YENerv+c6G/4idYANNXuHiVRMyAra7I2P06h+wQQLrvZAaVRdiGIsuD2VhVWp0XPF9aYz+AYtZwwbq3sfFg0gyAre7IKNN/g/YMIWwWm+gRuUUI4w8sR00QLBO9abG4Cx4xC5jA9Wv4uJaDTrW2yGjRTE8Gh+mhlNyDQSDw2LrxCH4zrWhxvQZ8OhewgaCzuLibBAdS02R0WgJPHyuUUMVE47ARYgtCBA7RgM1y0fBo0cuG6hyBBdHqpBRdYkBMuqtgIf3fWpAdAQCBInsRWMEZfQAcuwf+n1pjv0BG5DPBtz24GK3Kx1Fusiov+YHLEYpLCN6dF1cBqHJS3Gl2yJYbg4lx29x35fWhB+wUUVswG4TLjba0ZGnhYx223/ARqqEBfRw22GHYLtBXNM5hHJbTMlxsxU8JmexAbPluCg3o2ORAhktdrAXxQZ7BG6GqIqmAqLDeiDn3RB4TJnLBvQLcFGgR0eWgMz6DAbWhiDA1CIxPQzC6DmbIHrwmD2TDWhk4iJTgw3UYDGttmAEPxTTGVOMM1UJInxnE3/AZiWyASEdF+kCG/D9ERtNPuMnGGZnxHQcMLMV1NOO/wFLmCCP4PAjFqumHmQbIsBxMSVjODwCPUziaHkEcyazdAhGiph8MJKG62NmD5FHMGYyFa5g+IgJMG/a0W/KD1hSf3kE/R+xcfSDmxwCiOgFhvFtIJ9Owg/Y/N6yRRMNBPbAmCBX62O8EM9wjPZHZUDiD9jySbJFk4SW7UaQiUkYMeIxwEjpopdZPRYbIXIKdQjinYJhKJpCFUaqt15m3UhsNJFRuNaYIBXSzBFUhWI5qkRwXu5OEI3vTXfGD9iGQdjoKeWbYiiwnTxBys5vgqA8KpZ2gNg63pQgJg++t1k/YJsGQCNjNB3zK1BRMZ/f+V1oy1sSBPp2QYB2YvHF6NoHCOp8FR/L6kFjXgIdCZ9Q8SmBm5rdjSK9ojgEX5Hk1EdQDe1BkcBj+FgVAY2pU+kY/Q4V70ZzU+MGUSQkwQyhfo44Ntoh2G1tRJF6e/Cxtho0BsbT0fc1Kl73paMG7zF0EkWs1jgi2G0Ux28cgssaJUWi939n+sk/YJuDodElmY6Oz1DxrCMdzTN4gxnGAhuVQhFY5YLA/SaKgnGAWHUVULTXEnxsCYRGyzw6mj1ExcNmdHSZxXlErSDJot4IMK5QDI/CMJImk2RiKj521IFG3ZV01LqLijs16Rg8gfPwX0kSv38wwh6J4aQZRqY7SVJnAyQUGtUP0eF/AxU3/OhIGMF5VKSJ4QMMs5NiOAKYWRxJ8uIBUgUaITfpcLyMit8d6cjoy3m40gSyTBDgiBjSMGpfBJLmNP/ODOb/iDlCw/YqHSbnUXHemI4tLXiD2SayYPJUjOUiKKqNsbk9TZZUB4gNNDQu0KFxBhVnNOg425hLs/sXo3aRCDiMO0Y0WeoJEAtoCOfpEPqJTHWJg==';

const INITIAL_REGIONS: Region[] = [
  {
    id: 'R01',
    name: 'Right pocket',
    outer: [[0.0438,0.0474],[0.1218,0.0408],[0.1218,0.2711],[0.1141,0.2720],[0.1086,0.2844],[0.1051,0.3147],[0.0974,0.3393],[0.0842,0.3555],[0.0633,0.3592],[0.0425,0.3545],[0.0237,0.3431],[0.0104,0.3261],[0.0056,0.3043],[0.0056,0.2806],[0.0104,0.2474]],
    inner: [[0.0452,0.1137],[0.1030,0.1137],[0.0967,0.3147],[0.0912,0.3280],[0.0828,0.3374],[0.0459,0.3374],[0.0299,0.3261],[0.0195,0.3081],[0.0174,0.2872]],
    verified: false,
    source: 'Reference trace',
    instruction: 'Minimalist pocket trim',
    pattern: { bodyRegion: 'RIGHT_POCKET', grain: 90, allowance: 10, pieceCode: 'PKT-R', cutQuantity: 2, symmetryMirror: true },
    notches: [{ id: 'N1', edgeIndex: 0, t: 0.5, type: 'single' }]
  },
  {
    id: 'R02',
    name: 'Right leg',
    outer: [[0.1761,0.0190],[0.4273,0.0284],[0.4315,0.2777],[0.4356,0.3090],[0.4489,0.3460],[0.4732,0.3782],[0.4586,0.4502],[0.4468,0.5251],[0.4349,0.5991],[0.4224,0.6768],[0.4106,0.7583],[0.3953,0.9801],[0.1900,0.9801],[0.1816,0.2777],[0.1761,0.2777]],
    inner: [[0.2401,0.1365],[0.3814,0.1403],[0.3814,0.2483],[0.3897,0.2701],[0.4106,0.3109],[0.4001,0.3886],[0.3925,0.4654],[0.3862,0.5782],[0.3827,0.6929],[0.3765,0.9450],[0.2484,0.9450],[0.2422,0.5232],[0.2401,0.5232]],
    verified: false,
    source: 'Reference trace',
    instruction: 'Primary architectural panel',
    pattern: { bodyRegion: 'RIGHT_LEG_FRONT', grain: 90, allowance: 12, pieceCode: 'LEG-RF', cutQuantity: 1, symmetryMirror: true },
    notches: [{ id: 'N1', edgeIndex: 1, t: 0.35, type: 'single' }, { id: 'N2', edgeIndex: 5, t: 0.5, type: 'double' }]
  },
  {
    id: 'R03',
    name: 'Left leg',
    outer: [[0.8239,0.0190],[0.5727,0.0284],[0.5679,0.2777],[0.5637,0.3090],[0.5498,0.3460],[0.5268,0.3782],[0.5414,0.4502],[0.5532,0.5251],[0.5651,0.5991],[0.5776,0.6768],[0.5894,0.7583],[0.6047,0.9801],[0.8093,0.9801],[0.8177,0.2777],[0.8239,0.2777]],
    inner: [[0.7599,0.1365],[0.6187,0.1403],[0.6187,0.2483],[0.6103,0.2701],[0.5894,0.3109],[0.5999,0.3886],[0.6075,0.4654],[0.6138,0.5782],[0.6173,0.6929],[0.6235,0.9450],[0.7516,0.9450],[0.7578,0.5232],[0.7599,0.5232]],
    verified: false,
    source: 'Reference trace',
    instruction: 'Mirrored primary panel',
    pattern: { bodyRegion: 'LEFT_LEG_FRONT', grain: 90, allowance: 12, pieceCode: 'LEG-LF', cutQuantity: 1, symmetryMirror: true },
    notches: [{ id: 'N1', edgeIndex: 1, t: 0.35, type: 'single' }, { id: 'N2', edgeIndex: 5, t: 0.5, type: 'double' }]
  },
  {
    id: 'R04',
    name: 'Left pocket',
    outer: [[0.9562,0.0474],[0.8782,0.0408],[0.8782,0.2711],[0.8859,0.2720],[0.8914,0.2844],[0.8949,0.3147],[0.9026,0.3393],[0.9158,0.3555],[0.9367,0.3592],[0.9576,0.3545],[0.9763,0.3431],[0.9896,0.3261],[0.9944,0.3043],[0.9944,0.2806],[0.9896,0.2474]],
    inner: [[0.9548,0.1137],[0.8970,0.1137],[0.9033,0.3147],[0.9088,0.3280],[0.9172,0.3374],[0.9541,0.3374],[0.9701,0.3261],[0.9805,0.3081],[0.9826,0.2872]],
    verified: false,
    source: 'Reference trace',
    instruction: 'Minimalist pocket trim',
    pattern: { bodyRegion: 'LEFT_POCKET', grain: 90, allowance: 10, pieceCode: 'PKT-L', cutQuantity: 2, symmetryMirror: true },
    notches: [{ id: 'N1', edgeIndex: 0, t: 0.5, type: 'single' }]
  }
];

export const DEFAULT_TEMPLATE_PROCESSING: TemplateProcessingSettings = {
  brightness: 0,
  contrast: 0,
  grayscale: false,
  binaryThreshold: 185,
  adaptiveThreshold: false,
  adaptiveBlockSize: 11,
  cannyLow: 60,
  cannyHigh: 150,
  blurRadius: 0,
  noiseReduction: 0,
  erodeIterations: 0,
  dilateIterations: 0,
  minContourArea: 0.015,
  approxEpsilon: 0.006,
  previewProcessed: false,
  showDetectionPreview: false,
  compareSplit: 50
};

export const DEFAULT_GEOMETRY_SETTINGS: GeometrySettings = {
  activeTool: 'select',
  snapToGrid: false,
  snapToVertex: true,
  gridSizePx: 64,
  offsetDistancePx: 16,
  mirrorAxis: 'vertical',
  selectedVertexIndex: null,
  measureStart: null,
  measureEnd: null
};

export const DEFAULT_VECTOR_SETTINGS: VectorTraceSettings = {
  mode: 'monochrome',
  colorPrecision: 4,
  gradientStep: 24,
  cornerThreshold: 60,
  curveFitting: 'spline',
  pathPrecision: 4,
  filterSpeckle: 8,
  splineSmoothing: 45,
  minRegionSize: 1.5,
  nodeReduction: 25,
  liveCompare: false
};

export const DEFAULT_PATTERN_SETTINGS: PatternSettings = {
  patternType: 'print',
  sizeCode: 'M',
  gradingStepMm: 15,
  defaultAllowanceMm: 10,
  symmetryMode: 'mirror-x',
  showGrainLines: true,
  showSeamAllowance: true,
  showNotches: true,
  showAnnotations: true,
  measurements: [
    { id: 'waist', label: 'Waist Circumference', valueMm: 760, toleranceMm: 5, locked: false },
    { id: 'hip', label: 'Hip Seat', valueMm: 980, toleranceMm: 6, locked: false },
    { id: 'inseam', label: 'Inseam Length', valueMm: 790, toleranceMm: 8, locked: false },
    { id: 'outseam', label: 'Outseam Length', valueMm: 1060, toleranceMm: 8, locked: false },
    { id: 'hem', label: 'Hem Opening', valueMm: 540, toleranceMm: 4, locked: false }
  ]
};

export const DEFAULT_AI_SETTINGS: AiDesignSettings = {
  product: 'OMINEX — Wide-leg pants',
  concept: 'Minimal architectural geometry, black base, graphite linework, subtle silver accents.',
  symmetry: 'Mirror corresponding panels',
  activeMethod: 2,
  positivePrompt: '',
  negativePrompt: 'blurry, distorted seams, low resolution, watermark, text artifacts, 3d mockup shadows',
  referenceImageUrl: '',
  referenceFilename: '',
  maskSource: 'all-regions',
  controlImageType: 'contour-outline',
  model: 'flux-1-dev',
  seed: 428190,
  steps: 28,
  cfgScale: 6.5,
  denoiseStrength: 0.72,
  controlNetWeight: 0.85,
  conditioningStart: 0.0,
  conditioningEnd: 0.9,
  outputWidth: 2048,
  outputHeight: 1505,
  batchSize: 1,
  history: []
};

export const DEFAULT_STUDIO3D_SETTINGS: Studio3DSettings = {
  selectedPanelIds: ['R02'],
  transformMode: 'translate',
  showGizmos: true,
  projection: 'perspective',
  cameraPreset: 'free',
  shadingMode: 'solid',
  yaw: -18,
  pitch: 20,
  explode: 8,
  lightIntensity: 85,
  lightAzimuth: 35,
  ambientStrength: 35,
  materialRoughness: 0.65,
  baseColor: '#2a313a',
  textureSource: 'artwork',
  panelOffsets: {}
};

export const DEFAULT_SEWING_SETTINGS: SewingSettings = {
  selectedEdge: null,
  pendingPartnerEdge: null,
  showSeamLines: true,
  showAllowanceOverlay: true,
  lengthToleranceMm: 3
};

export const DEFAULT_SIMULATION_SETTINGS: SimulationSettings = {
  fabricPreset: 'cotton-twill',
  massGsm: 245,
  tensionStiffness: 0.82,
  compressionStiffness: 0.65,
  shearStiffness: 0.48,
  bendingStiffness: 0.08,
  damping: 0.12,
  friction: 0.35,
  gravity: 9.81,
  collisionDistanceMm: 2.5,
  selfCollision: true,
  solverQuality: 'standard',
  currentFrame: 0,
  totalFrames: 120,
  isPlaying: false
};

export const DEFAULT_PRODUCTION_SETTINGS: ProductionSettings = {
  outputWidthMm: 600,
  outputHeightMm: 1000,
  targetDpi: 300,
  bleedMm: 5,
  safeAreaMm: 10,
  colorProfile: 'sRGB',
  exportFormat: 'PNG',
  showPrintGuides: true,
  transferMode: 'artwork'
};

interface ProjectContextType {
  projectId: string;
  projectName: string;
  setProjectName: (name: string) => void;
  surface: SurfaceId;
  setSurface: (surface: SurfaceId) => void;
  surfacesMap: Partial<Record<SurfaceId, SurfaceData>>;
  source: string;
  filename: string;
  svgSource: string;
  width: number;
  height: number;
  regions: Region[];
  selectedRegionId: string | null;
  boundaryType: 'outer' | 'inner';
  seams: SeamPair[];
  artworkLayers: ArtworkLayerItem[];
  selectedArtworkId: string | null;
  setSelectedArtworkId: (id: string | null) => void;

  // Workspace Settings
  templateProcessing: TemplateProcessingSettings;
  setTemplateProcessing: (fields: Partial<TemplateProcessingSettings>) => void;
  processedPreviewUrl: string | null;
  edgePreviewUrl: string | null;
  detectedPreviewRegions: Region[];
  runTemplateProcessing: (applyDetected?: boolean) => Promise<void>;

  geometrySettings: GeometrySettings;
  setGeometrySettings: (fields: Partial<GeometrySettings>) => void;

  vectorSettings: VectorTraceSettings;
  setVectorSettings: (fields: Partial<VectorTraceSettings>) => void;
  tracedSvgPreview: string;
  tracedNodeCount: number;
  setTracedResult: (svg: string, nodes: number, regions?: Region[]) => void;

  patternSettings: PatternSettings;
  setPatternSettings: (fields: Partial<PatternSettings>) => void;
  physicalW: number;
  physicalH: number;
  updatePhysical: (w: number, h: number) => void;

  aiSettings: AiDesignSettings;
  setAiSettings: (fields: Partial<AiDesignSettings>) => void;

  studio3DSettings: Studio3DSettings;
  setStudio3DSettings: (fields: Partial<Studio3DSettings>) => void;

  sewingSettings: SewingSettings;
  setSewingSettings: (fields: Partial<SewingSettings>) => void;

  simulationSettings: SimulationSettings;
  setSimulationSettings: (fields: Partial<SimulationSettings>) => void;

  productionSettings: ProductionSettings;
  setProductionSettings: (fields: Partial<ProductionSettings>) => void;

  // Artwork actions
  addArtworkLayer: (layer: Omit<ArtworkLayerItem, 'id'>) => string;
  updateArtworkLayer: (id: string, fields: Partial<ArtworkLayerItem>) => void;
  deleteArtworkLayer: (id: string) => void;
  reorderArtworkLayer: (id: string, dir: 'up' | 'down') => void;

  // Visibility / Overlay
  showImage: boolean;
  setShowImage: (v: boolean) => void;
  showOuter: boolean;
  setShowOuter: (v: boolean) => void;
  showInner: boolean;
  setShowInner: (v: boolean) => void;
  showPoints: boolean;
  setShowPoints: (v: boolean) => void;
  showGrid: boolean;
  setShowGrid: (v: boolean) => void;
  showLabels: boolean;
  setShowLabels: (v: boolean) => void;
  showArt: boolean;
  setShowArt: (v: boolean) => void;
  overlayOpacity: number;
  setOverlayOpacity: (v: number) => void;

  // Navigation & Viewport
  workspace: WorkspaceId;
  setWorkspace: (w: WorkspaceId) => void;
  viewportLayout: ViewportLayoutMode;
  setViewportLayout: (layout: ViewportLayoutMode) => void;
  viewportModes: ViewportMode[];
  setViewportMode: (index: number, mode: ViewportMode) => void;
  activeViewportIndex: number;
  setActiveViewportIndex: (index: number) => void;
  isCanvasExpanded: boolean;
  setIsCanvasExpanded: (v: boolean) => void;
  cursorNorm: RegionPoint | null;
  setCursorNorm: (pt: RegionPoint | null) => void;

  // Engines & History
  engines: EngineInfo[];
  updateEngineConfig: (id: string, fields: Partial<EngineInfo>) => void;
  history: HistoryEntry[];
  future: HistoryEntry[];
  pushHistory: (label: string) => void;
  undo: () => void;
  redo: () => void;
  footerState: string;
  setFooterState: (s: string) => void;

  // Core Geometry & Project Mutations
  setSourceData: (source: string, filename: string, width: number, height: number, svgSource?: string) => void;
  setRegions: (regions: Region[], historyLabel?: string) => void;
  setSelectedRegionId: (id: string | null) => void;
  setBoundaryType: (type: 'outer' | 'inner') => void;
  setSeams: (seams: SeamPair[]) => void;
  addRegion: (region?: Partial<Region>) => Region;
  updateRegion: (id: string, fields: Partial<Region>, recordHistoryLabel?: string) => void;
  deleteRegion: (id: string) => void;
  verifyRegion: (id: string) => void;
  extractSvgRegions: () => void;

  // Storage & Export
  savedProjects: SavedProjectMeta[];
  lastAutosavedAt: string | null;
  createNewProject: () => void;
  saveToLocalLibrary: () => Promise<void>;
  loadFromLocalLibrary: (id: string) => Promise<void>;
  duplicateProject: () => void;
  exportProjectJson: () => void;
  importProjectJson: (jsonString: string) => void;

  // Modal & Notifications
  engineModalOpen: boolean;
  setEngineModalOpen: (v: boolean) => void;
  notify: (msg: string) => void;
  toastMessage: string | null;
}

const ProjectContext = createContext<ProjectContextType | undefined>(undefined);

const WORKSPACE_DEFAULT_VIEWPORT: Record<WorkspaceId, ViewportMode> = {
  import: 'template',
  geometry: 'geometry',
  vector: 'vector',
  pattern: 'pattern',
  artwork: 'artwork',
  'ai-design': 'controlnet',
  'studio-3d': 'spatial-3d',
  sewing: 'geometry',
  simulation: 'spatial-3d',
  blender: 'uv',
  production: 'artwork'
};

export function ProjectProvider({ children }: { children: React.ReactNode }) {
  const [projectId, setProjectId] = useState('proj-ominex-01');
  const [projectName, setProjectName] = useState('OMINEX / Wide-leg pants');
  const [surface, setSurfaceState] = useState<SurfaceId>('Front');
  const [surfacesMap, setSurfacesMap] = useState<Partial<Record<SurfaceId, SurfaceData>>>({});

  const [source, setSource] = useState(DEFAULT_TEMPLATE);
  const [filename, setFilename] = useState('Wide_leg_pants_FRONT_template.webp');
  const [svgSource, setSvgSource] = useState('');
  const [width, setWidth] = useState(2048);
  const [height, setHeight] = useState(1505);
  const [regions, setRegionsState] = useState<Region[]>(INITIAL_REGIONS);
  const [selectedRegionId, setSelectedRegionId] = useState<string | null>('R02');
  const [boundaryType, setBoundaryType] = useState<'outer' | 'inner'>('outer');
  const [seams, setSeams] = useState<SeamPair[]>([]);
  const [artworkLayers, setArtworkLayers] = useState<ArtworkLayerItem[]>([]);
  const [selectedArtworkId, setSelectedArtworkId] = useState<string | null>(null);

  const [templateProcessing, setTemplateProcessingState] = useState<TemplateProcessingSettings>(DEFAULT_TEMPLATE_PROCESSING);
  const [processedPreviewUrl, setProcessedPreviewUrl] = useState<string | null>(null);
  const [edgePreviewUrl, setEdgePreviewUrl] = useState<string | null>(null);
  const [detectedPreviewRegions, setDetectedPreviewRegions] = useState<Region[]>([]);

  const [geometrySettings, setGeometrySettingsState] = useState<GeometrySettings>(DEFAULT_GEOMETRY_SETTINGS);
  const [vectorSettings, setVectorSettingsState] = useState<VectorTraceSettings>(DEFAULT_VECTOR_SETTINGS);
  const [tracedSvgPreview, setTracedSvgPreview] = useState('');
  const [tracedNodeCount, setTracedNodeCount] = useState(0);

  const [patternSettings, setPatternSettingsState] = useState<PatternSettings>(DEFAULT_PATTERN_SETTINGS);
  const [physicalW, setPhysicalW] = useState(600);
  const [physicalH, setPhysicalH] = useState(1000);

  const [aiSettings, setAiSettingsState] = useState<AiDesignSettings>(DEFAULT_AI_SETTINGS);
  const [studio3DSettings, setStudio3DSettingsState] = useState<Studio3DSettings>(DEFAULT_STUDIO3D_SETTINGS);
  const [sewingSettings, setSewingSettingsState] = useState<SewingSettings>(DEFAULT_SEWING_SETTINGS);
  const [simulationSettings, setSimulationSettingsState] = useState<SimulationSettings>(DEFAULT_SIMULATION_SETTINGS);
  const [productionSettings, setProductionSettingsState] = useState<ProductionSettings>(DEFAULT_PRODUCTION_SETTINGS);

  const [showImage, setShowImage] = useState(true);
  const [showOuter, setShowOuter] = useState(true);
  const [showInner, setShowInner] = useState(true);
  const [showPoints, setShowPoints] = useState(true);
  const [showGrid, setShowGrid] = useState(false);
  const [showLabels, setShowLabels] = useState(true);
  const [showArt, setShowArt] = useState(true);
  const [overlayOpacity, setOverlayOpacity] = useState(100);

  const [workspace, setWorkspaceState] = useState<WorkspaceId>('geometry');
  const [viewportLayout, setViewportLayout] = useState<ViewportLayoutMode>('single');
  const [viewportModes, setViewportModes] = useState<ViewportMode[]>(['geometry', 'template', 'vector', 'artwork']);
  const [activeViewportIndex, setActiveViewportIndex] = useState(0);
  const [isCanvasExpanded, setIsCanvasExpanded] = useState(false);
  const [cursorNorm, setCursorNorm] = useState<RegionPoint | null>(null);

  const [engines, setEngines] = useState<EngineInfo[]>(INITIAL_ENGINES);
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [future, setFuture] = useState<HistoryEntry[]>([]);
  const [footerState, setFooterState] = useState('Reference geometry loaded · 4 panels ready');
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [engineModalOpen, setEngineModalOpen] = useState(false);
  const [savedProjects, setSavedProjects] = useState<SavedProjectMeta[]>([]);
  const [lastAutosavedAt, setLastAutosavedAt] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const notify = useCallback((msg: string) => {
    setToastMessage(msg);
    setFooterState(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToastMessage(null), 3200);
  }, []);

  const buildSnapshot = useCallback(
    () =>
      JSON.stringify({
        regions,
        seams,
        selectedRegionId,
        artworkLayers,
        patternSettings
      }),
    [regions, seams, selectedRegionId, artworkLayers, patternSettings]
  );

  const pushHistory = useCallback(
    (label: string) => {
      const entry: HistoryEntry = {
        label,
        timestamp: new Date().toLocaleTimeString(),
        snapshot: buildSnapshot()
      };
      setHistory(prev => [...prev.slice(-29), entry]);
      setFuture([]);
    },
    [buildSnapshot]
  );

  const serializeProject = useCallback(
    () => ({
      format: 'xelime-dgs-project',
      version: '4.0',
      projectId,
      projectName,
      surface,
      surfacesMap,
      filename,
      width,
      height,
      source,
      svgSource,
      regions,
      seams,
      artworkLayers,
      templateProcessing,
      geometrySettings,
      vectorSettings,
      patternSettings,
      physicalW,
      physicalH,
      aiSettings,
      studio3DSettings,
      sewingSettings,
      simulationSettings,
      productionSettings
    }),
    [
      projectId,
      projectName,
      surface,
      surfacesMap,
      filename,
      width,
      height,
      source,
      svgSource,
      regions,
      seams,
      artworkLayers,
      templateProcessing,
      geometrySettings,
      vectorSettings,
      patternSettings,
      physicalW,
      physicalH,
      aiSettings,
      studio3DSettings,
      sewingSettings,
      simulationSettings,
      productionSettings
    ]
  );

  // Hydrate autosave & saved index on mount
  useEffect(() => {
    listSavedProjects().then(setSavedProjects);
    loadAutosave().then(data => {
      if (data && Array.isArray(data.regions)) {
        // Only restore if valid project snapshot
        if (typeof data.projectName === 'string') setProjectName(data.projectName);
        if (typeof data.surface === 'string') setSurfaceState(data.surface as SurfaceId);
        if (typeof data.source === 'string') setSource(data.source);
        if (typeof data.filename === 'string') setFilename(data.filename);
        if (typeof data.width === 'number') setWidth(data.width);
        if (typeof data.height === 'number') setHeight(data.height);
        if (typeof data.svgSource === 'string') setSvgSource(data.svgSource);
        setRegionsState(data.regions as Region[]);
        if (Array.isArray(data.seams)) setSeams(data.seams as SeamPair[]);
        if (Array.isArray(data.artworkLayers)) setArtworkLayers(data.artworkLayers as ArtworkLayerItem[]);
        if (typeof data.physicalW === 'number') setPhysicalW(data.physicalW);
        if (typeof data.physicalH === 'number') setPhysicalH(data.physicalH);
      }
    });
  }, []);

  // Debounced autosave
  useEffect(() => {
    const t = window.setTimeout(() => {
      saveAutosave(serializeProject()).then(() => {
        setLastAutosavedAt(new Date().toLocaleTimeString());
      });
    }, 900);
    return () => window.clearTimeout(t);
  }, [serializeProject]);

  const setSurface = (nextSurface: SurfaceId) => {
    // Save current surface data into surfacesMap before switching
    setSurfacesMap(prev => {
      const updated = {
        ...prev,
        [surface]: { surface, source, filename, svgSource, width, height, regions, physicalW, physicalH }
      };
      const target = updated[nextSurface];
      if (target) {
        setSource(target.source);
        setFilename(target.filename);
        setSvgSource(target.svgSource);
        setWidth(target.width);
        setHeight(target.height);
        setRegionsState(target.regions);
        setPhysicalW(target.physicalW);
        setPhysicalH(target.physicalH);
        setSelectedRegionId(target.regions[0]?.id || null);
      }
      return updated;
    });
    setSurfaceState(nextSurface);
    notify(`Active surface switched to ${nextSurface}`);
  };

  const setWorkspace = (w: WorkspaceId) => {
    setWorkspaceState(w);
    const preferredMode = WORKSPACE_DEFAULT_VIEWPORT[w];
    setViewportModes(prev => {
      const next = [...prev];
      next[activeViewportIndex] = preferredMode;
      return next;
    });
  };

  const setTemplateProcessing = (fields: Partial<TemplateProcessingSettings>) => {
    setTemplateProcessingState(prev => ({ ...prev, ...fields }));
  };

  const runTemplateProcessing = async (applyDetected = false) => {
    try {
      const res = await processTemplateImage(source, templateProcessing);
      setProcessedPreviewUrl(res.processedDataUrl);
      setEdgePreviewUrl(res.edgeDataUrl);
      setDetectedPreviewRegions(res.detectedRegions);
      if (applyDetected && res.detectedRegions.length > 0) {
        pushHistory('Raster contour detection');
        setRegionsState(res.detectedRegions);
        setSelectedRegionId(res.detectedRegions[0]?.id || null);
        notify(`Applied ${res.detectedRegions.length} detected regions from Canvas 2D scan`);
      } else {
        notify(`Image processed · ${res.detectedRegions.length} candidate contours found`);
      }
    } catch {
      notify('Image processing failed on current source');
    }
  };

  const setGeometrySettings = (fields: Partial<GeometrySettings>) => {
    setGeometrySettingsState(prev => ({ ...prev, ...fields }));
  };

  const setVectorSettings = (fields: Partial<VectorTraceSettings>) => {
    setVectorSettingsState(prev => ({ ...prev, ...fields }));
  };

  const setTracedResult = (svg: string, nodes: number, newRegions?: Region[]) => {
    setTracedSvgPreview(svg);
    setTracedNodeCount(nodes);
    if (newRegions && newRegions.length > 0) {
      pushHistory('Vector trace extraction');
      setRegionsState(newRegions);
      setSelectedRegionId(newRegions[0]?.id || null);
    }
  };

  const setPatternSettings = (fields: Partial<PatternSettings>) => {
    setPatternSettingsState(prev => ({ ...prev, ...fields }));
  };

  const updatePhysical = (w: number, h: number) => {
    setPhysicalW(w);
    setPhysicalH(h);
    setProductionSettingsState(prev => ({ ...prev, outputWidthMm: w, outputHeightMm: h }));
  };

  const setAiSettings = (fields: Partial<AiDesignSettings>) => {
    setAiSettingsState(prev => ({ ...prev, ...fields }));
  };

  const setStudio3DSettings = (fields: Partial<Studio3DSettings>) => {
    setStudio3DSettingsState(prev => ({ ...prev, ...fields }));
  };

  const setSewingSettings = (fields: Partial<SewingSettings>) => {
    setSewingSettingsState(prev => ({ ...prev, ...fields }));
  };

  const setSimulationSettings = (fields: Partial<SimulationSettings>) => {
    setSimulationSettingsState(prev => ({ ...prev, ...fields }));
  };

  const setProductionSettings = (fields: Partial<ProductionSettings>) => {
    setProductionSettingsState(prev => ({ ...prev, ...fields }));
  };

  const addArtworkLayer = (layer: Omit<ArtworkLayerItem, 'id'>) => {
    pushHistory(`Add layer ${layer.name}`);
    const id = 'ART_' + Date.now().toString(36).slice(-5).toUpperCase();
    const item: ArtworkLayerItem = { id, ...layer };
    setArtworkLayers(prev => [...prev, item]);
    setSelectedArtworkId(id);
    return id;
  };

  const updateArtworkLayer = (id: string, fields: Partial<ArtworkLayerItem>) => {
    setArtworkLayers(prev => prev.map(l => (l.id === id ? { ...l, ...fields } : l)));
  };

  const deleteArtworkLayer = (id: string) => {
    pushHistory('Delete artwork layer');
    setArtworkLayers(prev => {
      const next = prev.filter(l => l.id !== id);
      if (selectedArtworkId === id) setSelectedArtworkId(next[0]?.id || null);
      return next;
    });
  };

  const reorderArtworkLayer = (id: string, dir: 'up' | 'down') => {
    setArtworkLayers(prev => {
      const idx = prev.findIndex(l => l.id === id);
      if (idx < 0) return prev;
      const target = dir === 'up' ? idx + 1 : idx - 1;
      if (target < 0 || target >= prev.length) return prev;
      const copy = [...prev];
      const [item] = copy.splice(idx, 1);
      copy.splice(target, 0, item);
      return copy;
    });
  };

  const setSourceData = (newSource: string, newFilename: string, newW: number, newH: number, newSvg?: string) => {
    setSource(newSource);
    setFilename(newFilename);
    setWidth(newW);
    setHeight(newH);
    setProcessedPreviewUrl(null);
    setEdgePreviewUrl(null);
    if (newSvg !== undefined) setSvgSource(newSvg);
    notify(`Imported ${newFilename} (${newW}×${newH})`);
  };

  const setRegions = (nextRegions: Region[], historyLabel?: string) => {
    if (historyLabel) pushHistory(historyLabel);
    setRegionsState(nextRegions);
  };

  const setViewportMode = (index: number, mode: ViewportMode) => {
    setViewportModes(prev => {
      const next = [...prev];
      next[index] = mode;
      return next;
    });
  };

  const addRegion = (reg?: Partial<Region>): Region => {
    pushHistory('Add region');
    let n = 1;
    while (regions.some(r => r.id === 'R' + String(n).padStart(2, '0'))) n++;
    const id = 'R' + String(n).padStart(2, '0');
    const newR: Region = {
      id,
      name: reg?.name || 'Region ' + n,
      outer: reg?.outer || [
        [0.32, 0.32],
        [0.68, 0.32],
        [0.68, 0.68],
        [0.32, 0.68]
      ],
      inner: reg?.inner || [],
      verified: false,
      source: reg?.source || 'Manual outline',
      instruction: reg?.instruction || '',
      pattern: reg?.pattern || { bodyRegion: '', grain: 90, allowance: patternSettings.defaultAllowanceMm, cutQuantity: 1 },
      notches: reg?.notches || []
    };
    setRegionsState(prev => [...prev, newR]);
    setSelectedRegionId(id);
    notify('Added region ' + id);
    return newR;
  };

  const updateRegion = (id: string, fields: Partial<Region>, recordHistoryLabel?: string) => {
    if (recordHistoryLabel) pushHistory(recordHistoryLabel);
    setRegionsState(prev =>
      prev.map(r => (r.id === id ? { ...r, ...fields, verified: fields.verified !== undefined ? fields.verified : false } : r))
    );
  };

  const deleteRegion = (id: string) => {
    pushHistory(`Delete ${id}`);
    setRegionsState(prev => {
      const next = prev.filter(r => r.id !== id);
      if (selectedRegionId === id) setSelectedRegionId(next[0]?.id || null);
      return next;
    });
    setSeams(prev => prev.filter(s => s.a.panel !== id && s.b.panel !== id));
    notify('Region removed');
  };

  const verifyRegion = (id: string) => {
    pushHistory(`Toggle verify ${id}`);
    setRegionsState(prev => prev.map(r => (r.id === id ? { ...r, verified: !r.verified } : r)));
  };

  const extractSvgRegions = () => {
    if (!svgSource.trim()) {
      notify('No SVG source loaded — import a .svg template first');
      return;
    }
    const extracted = sampleSvgTextToRegions(svgSource, width, height);
    if (!extracted.length) {
      notify('No closed vector paths found in SVG');
      return;
    }
    pushHistory('Extract SVG paths');
    setRegionsState(extracted);
    setSelectedRegionId(extracted[0].id);
    notify(`Extracted ${extracted.length} closed vector regions from SVG`);
  };

  const undo = () => {
    if (!history.length) return;
    const prev = history[history.length - 1];
    setFuture(f => [{ label: prev.label, timestamp: prev.timestamp, snapshot: buildSnapshot() }, ...f]);
    setHistory(h => h.slice(0, -1));
    const parsed = JSON.parse(prev.snapshot);
    setRegionsState(parsed.regions);
    setSeams(parsed.seams);
    setSelectedRegionId(parsed.selectedRegionId);
    if (parsed.artworkLayers) setArtworkLayers(parsed.artworkLayers);
    if (parsed.patternSettings) setPatternSettingsState(parsed.patternSettings);
    notify(`Undo: ${prev.label}`);
  };

  const redo = () => {
    if (!future.length) return;
    const next = future[0];
    setHistory(h => [...h, { label: next.label, timestamp: next.timestamp, snapshot: buildSnapshot() }]);
    setFuture(f => f.slice(1));
    const parsed = JSON.parse(next.snapshot);
    setRegionsState(parsed.regions);
    setSeams(parsed.seams);
    setSelectedRegionId(parsed.selectedRegionId);
    if (parsed.artworkLayers) setArtworkLayers(parsed.artworkLayers);
    if (parsed.patternSettings) setPatternSettingsState(parsed.patternSettings);
    notify(`Redo: ${next.label}`);
  };

  const createNewProject = () => {
    const newId = 'proj-' + Date.now().toString(36);
    setProjectId(newId);
    setProjectName('Untitled Garment Project');
    setRegionsState([]);
    setSeams([]);
    setArtworkLayers([]);
    setSelectedRegionId(null);
    setHistory([]);
    setFuture([]);
    notify('Created blank project');
  };

  const saveToLocalLibrary = async () => {
    await saveNamedProject(
      projectId,
      { name: projectName, surface, regionCount: regions.length },
      serializeProject()
    );
    setSavedProjects(await listSavedProjects());
    notify('Saved project to local IndexedDB library');
  };

  const loadFromLocalLibrary = async (id: string) => {
    const data = await loadNamedProject(id);
    if (!data) {
      notify('Could not locate saved project');
      return;
    }
    importProjectJson(JSON.stringify(data));
  };

  const duplicateProject = () => {
    const copyId = 'proj-' + Date.now().toString(36);
    setProjectId(copyId);
    setProjectName(projectName + ' (Copy)');
    notify('Duplicated project workspace');
  };

  const exportProjectJson = () => {
    const blob = new Blob([JSON.stringify(serializeProject(), null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${projectName.replace(/[/\\?%*:|"]/g, '_')}_DGS.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    notify('Project exported as JSON');
  };

  const importProjectJson = (jsonString: string) => {
    try {
      const d = JSON.parse(jsonString);
      if (!d || !Array.isArray(d.regions)) throw new Error('Invalid project structure');
      if (d.projectId) setProjectId(d.projectId);
      if (d.projectName) setProjectName(d.projectName);
      if (d.surface) setSurfaceState(d.surface);
      if (d.surfacesMap) setSurfacesMap(d.surfacesMap);
      if (d.filename) setFilename(d.filename);
      if (d.width) setWidth(d.width);
      if (d.height) setHeight(d.height);
      if (d.source) setSource(d.source);
      if (d.svgSource !== undefined) setSvgSource(d.svgSource);
      setRegionsState(d.regions);
      if (Array.isArray(d.seams)) setSeams(d.seams);
      if (Array.isArray(d.artworkLayers)) setArtworkLayers(d.artworkLayers);
      if (d.templateProcessing) setTemplateProcessingState(d.templateProcessing);
      if (d.geometrySettings) setGeometrySettingsState(d.geometrySettings);
      if (d.vectorSettings) setVectorSettingsState(d.vectorSettings);
      if (d.patternSettings) setPatternSettingsState(d.patternSettings);
      if (d.physicalW !== undefined) setPhysicalW(d.physicalW);
      if (d.physicalH !== undefined) setPhysicalH(d.physicalH);
      if (d.aiSettings) setAiSettingsState(d.aiSettings);
      if (d.studio3DSettings) setStudio3DSettingsState(d.studio3DSettings);
      if (d.sewingSettings) setSewingSettingsState(d.sewingSettings);
      if (d.simulationSettings) setSimulationSettingsState(d.simulationSettings);
      if (d.productionSettings) setProductionSettingsState(d.productionSettings);
      setSelectedRegionId(d.regions[0]?.id || null);
      notify('Project loaded successfully');
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : 'Unknown error';
      notify('Failed to load project: ' + msg);
    }
  };

  const updateEngineConfig = (id: string, fields: Partial<EngineInfo>) => {
    setEngines(prev => prev.map(e => (e.id === id ? { ...e, ...fields } : e)));
  };

  return (
    <ProjectContext.Provider
      value={{
        projectId,
        projectName,
        setProjectName,
        surface,
        setSurface,
        surfacesMap,
        source,
        filename,
        svgSource,
        width,
        height,
        regions,
        selectedRegionId,
        boundaryType,
        seams,
        artworkLayers,
        selectedArtworkId,
        setSelectedArtworkId,
        templateProcessing,
        setTemplateProcessing,
        processedPreviewUrl,
        edgePreviewUrl,
        detectedPreviewRegions,
        runTemplateProcessing,
        geometrySettings,
        setGeometrySettings,
        vectorSettings,
        setVectorSettings,
        tracedSvgPreview,
        tracedNodeCount,
        setTracedResult,
        patternSettings,
        setPatternSettings,
        physicalW,
        physicalH,
        updatePhysical,
        aiSettings,
        setAiSettings,
        studio3DSettings,
        setStudio3DSettings,
        sewingSettings,
        setSewingSettings,
        simulationSettings,
        setSimulationSettings,
        productionSettings,
        setProductionSettings,
        addArtworkLayer,
        updateArtworkLayer,
        deleteArtworkLayer,
        reorderArtworkLayer,
        showImage,
        setShowImage,
        showOuter,
        setShowOuter,
        showInner,
        setShowInner,
        showPoints,
        setShowPoints,
        showGrid,
        setShowGrid,
        showLabels,
        setShowLabels,
        showArt,
        setShowArt,
        overlayOpacity,
        setOverlayOpacity,
        workspace,
        setWorkspace,
        viewportLayout,
        setViewportLayout,
        viewportModes,
        setViewportMode,
        activeViewportIndex,
        setActiveViewportIndex,
        isCanvasExpanded,
        setIsCanvasExpanded,
        cursorNorm,
        setCursorNorm,
        engines,
        updateEngineConfig,
        history,
        future,
        pushHistory,
        undo,
        redo,
        footerState,
        setFooterState,
        setSourceData,
        setRegions,
        setSelectedRegionId,
        setBoundaryType,
        setSeams,
        addRegion,
        updateRegion,
        deleteRegion,
        verifyRegion,
        extractSvgRegions,
        savedProjects,
        lastAutosavedAt,
        createNewProject,
        saveToLocalLibrary,
        loadFromLocalLibrary,
        duplicateProject,
        exportProjectJson,
        importProjectJson,
        engineModalOpen,
        setEngineModalOpen,
        notify,
        toastMessage
      }}
    >
      {children}
    </ProjectContext.Provider>
  );
}

export function useProject() {
  const ctx = useContext(ProjectContext);
  if (!ctx) throw new Error('useProject must be used within a ProjectProvider');
  return ctx;
}
